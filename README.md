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

No environment variables are needed to run locally yet; the API picks up a root `.env` if there is one
(see [Environment variables](#environment-variables)).

## Commands

| Command          | What it does                                                          |
| ---------------- | --------------------------------------------------------------------- |
| `pnpm lint`      | `biome check .` on the whole repo, then `lint` in every package       |
| `pnpm format`    | `biome check --write .`: format, sort imports, safe fixes             |
| `pnpm typecheck` | `typecheck` (tsc, no emit) in every package                           |
| `pnpm test`      | `test` in every package that has one                                  |
| `pnpm build`     | `build` in every package that has one                                 |

`pnpm --filter @unorma/api build` bundles the API into `apps/api/dist/`, prints the bundle sizes and fails
when the code loaded at cold start goes over its size budget.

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
  db/                  Postgres schema, migrations, client                       stub
services/              Python
  agent/               LangGraph agent that watches for changes in the law       planned (README only)
  rag/                 RAG over legal texts, with links to articles              planned (README only)
scripts/               Python
  edr-import/          Weekly load of ЄДР open data into Postgres                uv project, stub main()
  kved-table-parser/   Держстат correspondence table → Postgres + static JSON    planned
fixtures/              Shared JSON fixtures for Python and TS tests              planned
evals/                 Evals for the AI features                                 planned
infra/                 Terraform
  bootstrap/           S3 bucket that holds the Terraform state                  set up
  app/                 Product infrastructure                                    backend only, no resources
.github/workflows/     CI (GitHub Actions): ci.yml                               set up
```

TypeScript packages are pnpm workspaces (`apps/*`, `packages/*`). Internal packages have no build step:
apps import their TypeScript sources through the workspace.

## Environment variables

[.env.example](.env.example) lists every variable name the code reads, without values. Copy it to `.env`
in the repo root (ignored by git) and fill it in. Where each app looks for it:

- **API** (`pnpm dev-api`): loads the root `.env` (`--env-file-if-exists=../../.env`); runs without it.
- **Web** (Next.js): reads `.env*` only from its own folder, so put its variables in `apps/web/.env.local`.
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
