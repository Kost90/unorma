# Unorma

Unorma checks whether a Ukrainian business (ФОП / ТОВ) stays "у нормі" after the switch from
КВЕД-2010 (ДК 009:2010) to **NACE 2.1-UA** on 1 January 2027 (Держстат order No. 191 of 28.10.2025).
The product UI is in Ukrainian. Copy and page sections follow the design in `Unorma — лендинг.html`.

## MVP scope

- Map old КВЕД-2010 codes to NACE 2.1-UA. When one old code splits into several new ones, show how many
  there are and let the user pick the ones that fit.
- Check whether the user can stay on the single tax (єдиний податок, groups 1–3) with the chosen new codes
  (Податковий кодекс України). The ЄДР does not hold the single-tax group (it is ДПС data), so the user
  picks it in the questionnaire.
- When no new code is found for an old one, ask the AI to suggest codes. Answers are grounded in a RAG index
  of legal texts with links to the articles.
- Find a ФОП / ТОВ in the ЄДР by ПІБ or ЄДРПОУ and pull in their activities. ЄДР open data is loaded into
  DynamoDB and refreshed weekly.
- The КВЕД-2010 → NACE 2.1-UA correspondence table lives in Postgres and is also exported as static JSON,
  so the web app can read it without calling the database.
- A LangGraph agent watches for changes in the law and keeps the RAG index up to date.
- Report with a status for each code, a 3-stage action plan, a lead form (lawyer help), and a subscription
  (Telegram / email).
- **Out of scope for the MVP:** everything marked "Скоро" on the landing page (licences, military records,
  renewal reminders, construction checks, multi-client view for accountants).

## Repository layout

```text
apps/
  api/                 AWS Lambda handlers (TypeScript, Node.js)
  web/                 Next.js: landing page and checker UI
  mcp/                 MCP server (TypeScript)
packages/
  shared/              Zod schemas, shared types and constants for every TS app
    schemas/  types/  constants/
  rules/               Deterministic check engine: code mapping, single-tax eligibility. Pure functions
  db/                  Postgres (Neon + pgvector) schema, migrations, client
services/              Python
  agent/               LangGraph agent that watches for changes in the law
  rag/                 RAG over legal texts, with links to articles
scripts/               Python
  edr-import/          Loads ЄДР open data into DynamoDB (weekly)
  kved-table-parser/   Parses the Держстат correspondence table into Postgres and static JSON
fixtures/              Shared JSON fixtures (e.g. ПІБ normalization cases) used by Python and TS tests
evals/                 Evals for the AI features (code suggestions, agent answers)
infra/                 Terraform, one state per stack (`bootstrap`, `app/envs/prod`)
  bootstrap/           S3 bucket that holds the Terraform state
  app/
    modules/           static_site, lambda_function, dynamodb_table
    envs/prod/         The production stack: wires the modules together
.github/workflows/     CI (GitHub Actions): ci.yml
```

## Data storage

- **DynamoDB** (`unorma-prod-edr`): a copy of the whole ЄДР, legal entities and ФОП. Each item keeps only what
  the check needs: name or ПІБ, status, КВЕД codes, oblast, registration date.
- **PostgreSQL** (Neon + pgvector): rules; the КВЕД-2010 → NACE 2.1-UA table; the NACE code list with vectors;
  leads and subscriptions; later the document chunks for RAG and the state of the LangGraph agent.

Postgres tables (`packages/db/schema/`):

- `kved_codes` (old classes) and `nace_codes` (all four levels, `parent_code` points one level up) are separate:
  the same number can mean different things in the two classifiers. `nace_codes.embedding` is `vector(768)`.
- `kved_nace_links`: many-to-many between them, with "Тип зміни" and the description of what moves. An old code
  without rows has no match.
- `legal_rules`: one row per version, unique by `rule_id` + `version`. When the law changes, set `valid_to` (the last
  day it applies) on the old version and insert the next one; never delete or rewrite a version.
  Versions of one rule cannot overlap in time. If a version was wrong from the start, set `superseded_at` on it and
  insert the corrected one with any dates; queries for a check must skip superseded rows.
  `legal_rule_nace_codes` holds the codes of a version, at any level. `effect = 'allowed'` means that every code the
  rule does not list is blocked, so load such rules without filtering by code.
- `legal_rules.params` is JSON with its own Zod schema per `topic`. A new topic needs a value in `RULE_TOPICS`,
  a schema and a migration.
- `leads` and `subscriptions` hold personal data. Neon has two branches, `main` (production) and `dev`: never reset
  `dev` from `main`, it would copy that data.

DynamoDB keys (strings `PK` and `SK`):

| Item         | PK                | SK                                |
| ------------ | ----------------- | --------------------------------- |
| Legal entity | `EDRPOU#12345678` | `INFO`                            |
| ФОП          | `FOP#шевченко`    | `тарас#григорович#київська#<ID>`  |

- A ФОП has no ЄДРПОУ, and the open data has no РНОКПП. ПІБ is not unique, so the SK ends with the registry
  record number.
- ФОП search is a `Query`: PK is the surname, `begins_with` on SK narrows it by first name, по батькові and
  oblast, in this order. End a complete part with `#` (`тарас#`), or `тарасій` matches too. Always set
  `Limit`: a common surname can use up the read capacity. Never `Scan`; the Lambda role does not allow it.
- The import and the search normalize ПІБ the same way (lower case, one apostrophe, no extra spaces). The
  shared cases are in `fixtures/`.
- The import keeps the previous dump and compares the new one with it by the generated key (PK + SK) and a hash
  of the stored item fields, not by record ID. It writes an item when its key is new or its hash differs, and
  deletes only the keys that the new dump does not generate. This also covers a changed name or oblast, new
  normalization rules and a new record number. It does not read the table for this.
- The previous dump is the import's only record of what is in the table, so:
  - it stores the generated PK and SK and the hash for every item. Delete by the stored keys, never by
    recomputed ones: the normalization rules may have changed since;
  - replace it only after every write and delete has succeeded. Until then keep the new dump, with its keys, as
    pending. After a failure finish the same pending dump before taking a newer one: otherwise items it has
    already written can stay in the table forever. If the pending dump is lost, recover as below;
  - stop before any change when the new file has far fewer records or too many deletions: it may be truncated;
  - it holds ПІБ and lives in `scripts/edr-import/data/`, which git ignores. If it is lost, rebuild it
    (keys and hashes) with a full `Scan` under the import's credentials, or reload everything into an empty table.
- A ФОП cannot be read by record ID alone, so `EdrEntity.id` has to carry the full key. That key contains
  ПІБ: pass it only in request and response bodies.

## Stack and tooling

- **Node.js ≥ 24**. `.nvmrc` holds `24` (nvm/fnm do not accept ranges); the lower bound is enforced by
  `engines.node: ">=24"` in the root `package.json` together with `engineStrict: true` in `pnpm-workspace.yaml`.
  pnpm 12 is pinned via `packageManager`. pnpm settings go in `pnpm-workspace.yaml`; since pnpm 11 `.npmrc` is read only for auth and registry.
- **pnpm workspaces**: the root `pnpm-workspace.yaml` lists `apps/*` and `packages/*`.
- **TypeScript 7** (installed at the root). Every TS package has a `tsconfig.json` that extends the root
  `tsconfig.base.json` (strict, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, etc.). Do not
  weaken those options in a package. `tsc` only type-checks (`noEmit`, `moduleResolution: "Bundler"`);
  bundlers emit JS (esbuild for Lambda and MCP, Next.js for web).
- Global types are opt-in: the base sets `types: []`, and a package adds `"types": ["node"]` only if it
  needs Node. `packages/rules` and `packages/shared` have no Node types on purpose.
- **Biome 2** for lint and formatting (root `biome.json`; 2 spaces, double quotes, semicolons, width 100).
  No ESLint, no Prettier. Markdown is excluded from Biome. Do not disable rules inline with
  `biome-ignore` unless the owner agrees.
  Line endings are LF everywhere: `.gitattributes` sets `eol=lf`, because Biome rejects CRLF.
- **Zod**: always `import * as z from "zod/mini"`, never classic `zod`. The mini API is functional
  (`z.string().check(z.regex(...))`, `z.optional(...)`), so esbuild tree-shakes it, and the Lambda bundle
  stays small.
- **API (`apps/api`)**: one Hono app (`hono/tiny`), deployed as **one Lambda** (handler `handler.handler`,
  adapter `@hono/aws-lambda`; in Hono 5 it is no longer `hono/aws-lambda`). Request bodies are
  validated with `validateJson(<schema from @unorma/shared>)`, and errors use the shared `ApiError`
  envelope. `build.ts` bundles with esbuild (minified ESM, `@aws-sdk/*` external, code splitting, a
  `createRequire` banner for CommonJS deps) and
  **fails when the code loaded at cold start (entry + statically imported chunks) exceeds
  `MAX_ENTRY_BYTES`**. Load heavy route dependencies (Postgres
  client, AI SDK) with `await import()` inside the handler, so they go into their own chunk and stay out of
  the cold start. Lambda settings for Terraform: runtime `nodejs24.x`, `arm64`, at least 512 MB, no
  `--enable-source-maps`.
- **Web (`apps/web`)**: Next.js 16 (App Router, Turbopack). `transpilePackages` compiles `@unorma/shared`.
  `next-env.d.ts` is generated (`next typegen`), so the `typecheck` script runs `next typegen && tsc`.
- **Database (`packages/db`)**: Drizzle ORM on Postgres 18 (Neon) with pgvector. Change the tables in `schema/`, then
  run `pnpm db-generate` and commit the SQL in `migrations/`; never edit a migration that has been applied. If another
  migration was merged first, delete yours and generate it again: Drizzle skips a migration older than the last one.
  If the deleted one was already applied to `dev`, first undo its changes there and delete its row from
  `drizzle.__drizzle_migrations`; `db-migrate` warns about such rows. Try unfinished migrations in a container.
  drizzle-kit does not create extensions or exclusion constraints: add them to the migration by hand. Migrations use the direct
  connection (no `-pooler` in the host). Only the owner migrates production (`infra/README.md`).
- **Python 3.14**, pinned per project in `.python-version` (`requires-python = ">=3.14,<3.15"`).
  uv for environments and dependencies, ruff for lint and formatting, pyright in strict mode (all
  configured in `pyproject.toml`). Each Python project (`scripts/*`, `services/*`) is its own uv project
  with its own `uv.lock` and `.venv`; there is no root uv workspace.
- **CI**: GitHub Actions, `.github/workflows/ci.yml`, runs on every PR and on push to `main`.
  Job `TypeScript`: `pnpm install --frozen-lockfile`, then `pnpm lint`, `typecheck`, `test`, `build`.
  Job `Python (<project>)`: only when `scripts/`, `services/`, `fixtures/` or `ci.yml` change; one
  matrix entry per folder with a `pyproject.toml` (found automatically): `uv sync --locked`,
  `ruff check`, `ruff format --check`, `pyright`, `pytest`. A new Python project must ship with at
  least one test (a smoke test is enough): `pytest` exits with code 5 when it collects none. uv is
  pinned in the workflow (`setup-uv` `version`); bump it there together with the local uv.
  Job `Terraform`: only when `infra/` or `ci.yml` change; `terraform fmt -check`, then
  `init -backend=false` and `validate` in every `infra/*/` and `infra/*/envs/*/` with `.tf`
  files (found automatically).
  Terraform is pinned there (`terraform_version`). The job has no AWS credentials and never reads state;
  do not add `terraform plan` to it, because its output can put secrets in the logs.
  Job `Migrations`: only when `packages/db`, `packages/shared`, the root `package.json`, the lockfile,
  `pnpm-workspace.yaml`, `tsconfig.base.json`, `.nvmrc` or `ci.yml` change. It checks that merged migrations are
  unchanged and new ones come last, and that the migrations match the schema; then, in a Postgres container with
  pgvector, it applies them to an empty database, runs the seed twice and `db-test`. It has no access to Neon.
  Job `CI OK` is the single gate: a skipped Python, Terraform or Migrations job counts as success, a failed or
  cancelled job fails it. In the GitHub branch protection (or ruleset) for `main` and `develop`, `CI OK` must be
  set as the required status check; that is a manual setting outside the repo.
  Third-party actions are pinned to a commit SHA.
- **Git hooks**: lefthook (`lefthook.yml`), installed by `pnpm install` through the root `prepare` script.
  The pre-commit hook runs `biome check`; the `typecheck` script of the changed TS packages and their
  dependents (never `tsc <files>`, which ignores `tsconfig.json`); ruff + pyright in each changed uv
  project; `terraform fmt -check`. It never changes files. Staged files decide which checks run, but tsc,
  ruff and pyright read the whole working tree, so only CI catches a file you forgot to stage. Tests, builds and
  `terraform validate` run only in CI. Never bypass the hooks (`--no-verify`).
- **Infra**: Terraform (≥ 1.17) in `infra/`, AWS region `eu-central-1` (Frankfurt). `infra/bootstrap` creates
  the state bucket; product resources go in `infra/app`: reusable modules in `modules/`, one stack per
  environment in `envs/`. State is in S3 with native locking (`use_lockfile`,
  no DynamoDB); each stack has its own `key` in `backend.tf`. `.terraform.lock.hcl` is committed; state, plan
  files and `*.tfvars` never are. Never write secrets in `.tf` files. Commands and state recovery: `infra/README.md`.

### Commands

Root `lint`, `typecheck`, `test` and `build` run the script with the same name in every package
(`pnpm -r --if-present`), so each new package must define the ones it supports. Keep this list in sync
with `package.json`; entries marked "planned" do not exist yet.

```sh
pnpm install
pnpm lint              # biome check . on the whole repo + `lint` in every package
pnpm format            # biome check --write . (format, sort imports, safe fixes) for the whole repo
pnpm typecheck         # `typecheck` (tsc) in every package
pnpm test              # `test` in every package that has one
pnpm build             # `build` in every package that has one
pnpm dev-api           # local API on http://localhost:8787 (tsx watch, loads the root .env if present)
pnpm dev-web           # Next.js on http://localhost:3000
pnpm db-generate       # write a migration for the changes in packages/db/schema (no database needed)
pnpm db-migrate        # apply migrations to DEV_DATABASE_URL (MIGRATION_DATABASE_URL wins if set)
pnpm db-seed           # a few test rows per table, dev only, safe to repeat
pnpm db-test           # test the constraints on the migrated and seeded dev database
pnpm --filter @unorma/api build   # Lambda bundle in apps/api/dist/, prints sizes, enforces the budget
# Python: run inside any Python project folder
uv sync && uv run ruff check . && uv run ruff format --check . && uv run pyright && uv run pytest
```

## How Claude works in this repo (most important)

The owner writes about 60% of the code: **all of the business logic**. Claude does not write business
logic unless the current request explicitly asks for it.

**Business logic** includes: `packages/rules`; code mapping and the selection flow; single-tax rules;
ПІБ normalization; ЄДР search and ranking; the rules for parsing the Держстат table; prompts and the agent
graph / RAG retrieval logic. If you are not sure whether something counts, ask.

**Claude's job:**

- Boilerplate, configs, scaffolding, wiring between modules, infra, CI, test scaffolds, and anything the
  owner explicitly asks for.
- **Implementation plans** for features: steps, files to touch, interfaces and Zod schemas. Mark clearly
  which parts the owner writes and which parts Claude writes.
- **Code review**, on request or after a change. Claude may launch the `code-reviewer` subagent
  (`.claude/agents/code-reviewer.md`). Reviews cover correctness and the rules below.

When scaffolding needs a piece of business logic, leave a typed stub and describe it in the plan:

```ts
export function mapKvedCode(code: KvedCode): NaceMapping {
  // TODO(owner): resolve old code to NACE 2.1-UA candidates; split codes return several
  throw new Error("Not implemented");
}
```

## Code rules

- **No `any`**, explicit or implicit. Use `unknown` and narrow it, or parse it with Zod. No `@ts-ignore`;
  `@ts-expect-error` only with a comment saying why. Do not silence type errors with `as` casts.
- **Constants**
  - used by more than one app or package → `packages/shared/constants/`
  - used by several files inside one app (one Lambda, or web) → a separate `constants.ts` in that app
  - used by one file only → keep it in that file
- **Types and interfaces** follow the same rule: `packages/shared/types/` → a `types.ts` in the app →
  local. Zod schemas live in `packages/shared/schemas/`; derive their types with `z.infer` next to the
  schema instead of writing them twice.
- Internal packages (`packages/*`) have **no `src/` folder**. Apps import their TypeScript sources
  directly through the workspace, with no separate build step. Every package is `"type": "module"`.
  A package's public API is its `exports` map in `package.json` (`".": "./index.ts"`; add subpaths such
  as `"./schemas"` when those folders appear); do not import internal files around it. A consumer adds
  the dependency as `"@unorma/<name>": "workspace:*"`.
- `erasableSyntaxOnly` is on: no enums (use `as const` objects), no namespaces, no constructor parameter
  properties, so esbuild and Node type stripping can run the code as is.
- **Environment variables**: read `process.env` only in a single `config.ts` per app or package. It parses
  the env with a Zod schema at startup, fails fast on invalid values, and exports a typed `config` object.
  In Next.js keep server-only variables and `NEXT_PUBLIC_` variables in separate schemas. Python uses the
  same pattern: one `config.py` built on pydantic-settings.
  Every variable a config reads is listed by name, without a value, in the root `.env.example`. Locally
  the API loads the root `.env` (`--env-file-if-exists=../../.env` in its `dev` script); Next.js reads only
  `apps/web/.env*`.
- Biome enforces part of this: `noExplicitAny`, `noNonNullAssertion` (no `!`), `noProcessEnv` (off only
  in `**/config.ts`), `useImportType`, `useNodejsImportProtocol`, no unused variables or imports.
- Validate with Zod at every external boundary: API requests, AI responses, ЄДР rows, parser output.
- `packages/rules` stays pure and deterministic: no I/O, no network, no AI calls.
- ПІБ and other ЄДР data are personal data. Do not log them and do not send them to third-party services
  (AI providers, analytics, etc.). Our own storage on AWS and Neon is allowed. The DynamoDB keys contain ПІБ: do
  not log them, do not put them in URLs, and keep CloudWatch Contributor Insights off for the table.
- The generated КВЕД JSON is never edited by hand. Change the parser and re-run it.

## Git

- `main` is the release branch and `develop` is the working branch. Feature branches start from `develop`.
- **Claude never commits and never pushes** (no `git commit`, `git push`, no PR creation), even when a task
  looks finished. The owner always does it. Claude may stage nothing and only suggests a commit message
  when asked.
