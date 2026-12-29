"""Typos in the source sheet.

Each one names the exact text it replaces, so it fails when Держстат fixes the file.
"""

from collections.abc import Iterable
from typing import NamedTuple

from kved_table_parser.sources import TableRow


class TextCorrection(NamedTuple):
    kved_code: str
    nace_code: str
    wrong: str
    right: str


CORRECTIONS = (
    TextCorrection("16.21", "16.21", "д+G141еревини", "деревини"),
    # Two activities on one line. Not a rule for all " - ": elsewhere it is an ordinary dash.
    TextCorrection(
        "41.20",
        "41.00",
        " - будівництво повітряних будівель",
        "\n- будівництво повітряних будівель",
    ),
)


def apply_corrections(
    rows: Iterable[TableRow], corrections: Iterable[TextCorrection] = CORRECTIONS
) -> list[TableRow]:
    result = list(rows)
    for fix in corrections:
        found = [
            index
            for index, row in enumerate(result)
            if (row.kved_code, row.nace_code) == (fix.kved_code, fix.nace_code)
            and row.moved_activities.count(fix.wrong) == 1
        ]
        if len(found) != 1:
            raise ValueError(f"The correction no longer matches the source, remove it: {fix}")
        row = result[found[0]]
        result[found[0]] = row._replace(
            moved_activities=row.moved_activities.replace(fix.wrong, fix.right)
        )
    return result
