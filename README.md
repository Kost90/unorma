# Unorma

Unorma checks whether a Ukrainian business (ФОП / ТОВ) stays "у нормі" after the switch from КВЕД-2010
to NACE 2.1-UA on 1 January 2027: it maps old activity codes to new ones and checks whether the business
can stay on the single tax (groups 1–3). The product UI is in Ukrainian.

Project rules, scope and conventions are in [CLAUDE.md](CLAUDE.md).

## Requirements

- **Node.js 24 or newer** (`.nvmrc` holds `24`; `nvm use` or `fnm use` picks it up).
- **pnpm 12**, pinned in `package.json` (`packageManager`). Run `corepack enable` once and it uses the
  pinned version. Corepack ships with Node 24; on Node 25 or newer install it first with
  `npm i -g corepack`.
- **uv**, for the Python projects only. It downloads Python 3.14 from each project's `.python-version`.
- **Terraform 1.17 or newer**, for `infra/` only.

## Quick start

```sh
pnpm install      # install all workspace packages and the git hooks
pnpm build        # build every package that has a build script (API Lambda bundle, Next.js app)
```

Run locally:

```sh
pnpm dev-api      # API on http://localhost:8787 (tsx watch)
pnpm dev-web      # web app on http://localhost:3000 (Next.js)
```

The web app needs no setup, but checking codes in it also needs the local API. The API and the `db-*` commands need
`DEV_DATABASE_URL` in the root `.env`, and the API also needs `TURNSTILE_SECRET_KEY` and `TELEGRAM_WEBHOOK_SECRET`
(see [Environment variables](#environment-variables)).

## Commands

| Command                | What it does                                                    |
| ---------------------- | --------------------------------------------------------------- |
| `pnpm lint`            | `biome check .` on the whole repo, then `lint` in every package |
| `pnpm format`          | `biome check --write .`: format, sort imports, safe fixes       |
| `pnpm typecheck`       | `typecheck` (tsc, no emit) in every package                     |
| `pnpm test`            | `test` in every package that has one                            |
| `pnpm build`           | `build` in every package that has one                           |
| `pnpm db-generate`     | Write a migration for the changes in `packages/db/schema`       |
| `pnpm db-migrate`      | Apply the migrations to the dev database                        |
| `pnpm db-seed`         | Add a few test rows to every table of the dev database          |
| `pnpm db-import`       | Load the КВЕД and NACE codes and their links into dev (*)       |
| `pnpm db-import-rules` | Load the single-tax rules into dev, after `db-import` (*)       |
| `pnpm db-test`         | Test the constraints on the migrated and seeded dev database    |

(*) Like `db-migrate`, it goes to production instead when `MIGRATION_DATABASE_URL` is set in the shell. The first line of
the output names the variable that was used.

`pnpm --filter @unorma/api build` bundles the API into `apps/api/dist/`, prints the bundle sizes and fails
when the code loaded at cold start goes over its size budget.

The `db-*` commands read `DEV_DATABASE_URL` from the root `.env`: the `dev` branch in Neon, or a local container:

```sh
docker run -d --name unorma-db -e POSTGRES_PASSWORD=postgres -p 127.0.0.1:5432:5432 pgvector/pgvector:0.8.7-pg18
# DEV_DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/postgres
```

Each Python project (`scripts/*`, `services/*`) is its own uv project. Inside its folder:

```sh
uv sync && uv run ruff check . && uv run ruff format --check . && uv run pyright && uv run pytest
```

## Git hooks

`pnpm install` sets up a pre-commit hook ([lefthook.yml](lefthook.yml)). Staged files decide which
checks run: Biome and `typecheck` for TypeScript, ruff and pyright for Python (needs `uv`), `terraform fmt`
for `infra/` (needs `terraform`). It never changes files: fix what it reports, stage the fix and commit again.

The type checks and the Python checks read the whole working tree, not only the staged files. So an unfinished
unstaged edit can block a commit, and a new file you forgot to stage is caught only by CI. If the hook says the
lockfile is out of date, run `pnpm install` and stage `pnpm-lock.yaml`.

## Repository layout

```text
apps/
  api/                 Hono API, deployed as one AWS Lambda (TypeScript)         set up
  web/                 Next.js: landing page and checker UI                      set up
  mcp/                 MCP server (TypeScript)                                   stub
packages/
  shared/              Zod schemas, shared types and constants                   set up
  rules/               Deterministic check engine (pure functions)               stub
  db/                  Postgres schema, migrations, seed                         set up
services/              Python
  agent/               LangGraph agent that watches for changes in the law       planned (README only)
  rag/                 RAG over legal texts, with links to articles              planned (README only)
scripts/               Python
  edr-import/          Weekly load of ЄДР open data into DynamoDB                postponed, stub main()
  kved-table-parser/   Держстат files → packages/shared/data/classifier.json     set up
fixtures/              Shared JSON fixtures for Python and TS tests              postponed with the ЄДР
evals/                 Evals for the AI features                                 planned
infra/                 Terraform
  bootstrap/           S3 bucket that holds the Terraform state                  set up
  app/                 Site and API: modules/, envs/prod/                        set up
.github/workflows/     GitHub Actions: ci.yml (checks), deploy.yml (releases)    set up
```

TypeScript packages are pnpm workspaces (`apps/*`, `packages/*`). Internal packages have no build step:
apps import their TypeScript sources through the workspace.

The code input on the site searches in the browser, without the API: `next build` writes the КВЕД-2010 codes from
`classifier.json` to `/kved-codes.json` (`apps/web/app/kved-codes.json/route.ts`).

## Environment variables

[.env.example](.env.example) lists every variable name the code reads, without values. Copy it to `.env`
in the repo root (ignored by git) and fill it in. Where each app looks for it:

- **API** (`pnpm dev-api`): loads the root `.env` (`--env-file-if-exists=../../.env`); needs `DEV_DATABASE_URL`,
  `TURNSTILE_SECRET_KEY` (a test key) and `TELEGRAM_WEBHOOK_SECRET` (32 to 256 random characters from `A-Z`, `a-z`, `0-9`,
  `_` and `-`), see `.env.example`.
- **Database** (`pnpm db-*`): the root `.env` too.
- **Web** (Next.js): reads `.env*` only from its own folder. `apps/web/.env.development` (`pnpm dev-web`, tests) and
  `apps/web/.env.production` (`pnpm build`) are committed: everything in them ends up in the browser, so never put a
  secret there. Override a value locally in `apps/web/.env.local`.
- **Python projects**: no `config.py` yet; when added, it reads a `.env` in the project's own folder
  through pydantic-settings.

Each app or package reads the environment only in its own `config.ts` (or `config.py` in Python),
which validates it at startup.

## AWS

- Region: **`eu-central-1`** (Frankfurt).
- API: one Lambda, handler `handler.handler`, runtime `nodejs24.x`, `arm64`, at least 512 MB.
- Infrastructure is described with Terraform in `infra/`; state is kept in S3. See
  [infra/README.md](infra/README.md).

## Contributing

- `main` is the release branch, `develop` is the working branch. Start feature branches from `develop`.
- Line endings are LF everywhere (`.gitattributes`); Biome rejects CRLF.
- Lint and formatting: Biome only, no ESLint or Prettier. Python: ruff and pyright (strict).
