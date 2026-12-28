# edr-import

**Postponed**, `main()` is a stub. The reason and when to come back to it: root `CLAUDE.md`, "MVP scope".

Weekly job that downloads ЄДР open data (ФОП / ТОВ and their activities) and loads it into DynamoDB.
The API searches this data by ПІБ or ЄДРПОУ for the web app. The key design is in the root `CLAUDE.md`,
"Data storage".

ПІБ and other ЄДР fields are personal data: never log them and never send them to third-party services.

## Setup

Python 3.14 is pinned in `.python-version`; uv downloads it if needed.

```sh
uv sync                 # create .venv with runtime and dev dependencies
uv run edr-import       # run the import
```

## Checks

```sh
uv run ruff check .
uv run ruff format --check .
uv run pyright          # strict mode
uv run pytest
```
