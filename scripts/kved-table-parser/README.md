# kved-table-parser

Builds `packages/shared/data/classifier.json` from two Держстат files in `data/`: the КВЕД-2010 codes, the
NACE 2.1-UA codes (all four levels) and the links between them. The JSON is committed and never edited by hand.
`pnpm db-import` loads it into Postgres.

| Data                                      | Source                                                             |
| ----------------------------------------- | ------------------------------------------------------------------ |
| old codes, links, titles of new classes   | `tv_nace_2.1ua_24.11.2026.xlsx`, main sheet "КВЕД2010-NACE 2.1-UA" |
| check of the links, link 45.40 → 95.32    | the same file, reverse sheet "NACE 2.1-UA-КВЕД2010"                |
| list of new codes, titles of upper levels | `nace2.1-ua_hierarchy_8.10.2026.csv`                               |

The two sheets hold the same links in both directions, but each has mistakes. The main one agrees with the change
log (sheet "Зміни"), so its types and descriptions win. The reverse one misses some changes and has descriptions in
wrong rows. Known differences are listed in `constants.py`; any new one stops the parser.

Links that Держстат removed are not imported: 64.20 → 64.22 and 93.29 → 84.25. The note on the second one is
ambiguous ("вилучено відповідність, але залишилось у класі 84.25, не скасовувати для нас"), but neither sheet has it.

26.20 is "n:m" with a single new code in both sheets. To see whether a code splits, count its links, not its type.

## Setup

Python 3.14 is pinned in `.python-version`; uv downloads it if needed.

```sh
uv sync
uv run kved-table-parser   # rewrites classifier.json
```

## When Держстат publishes a new version

1. Put the new files in `data/`, delete the old ones and update the paths in `constants.py`.
2. Run the parser. It stops when the columns, a code or a type of change is not what it expects, and when a typo from
   `corrections.py` is gone, or when the known exceptions in `constants.py` no longer match. Compare the result with
   the new entries in "Зміни".
3. Update the counts in `tests/test_sources.py`, read the diff of the JSON, then run `pnpm db-import`.

## Checks

```sh
uv run ruff check .
uv run ruff format --check .
uv run pyright          # strict mode
uv run pytest
```
