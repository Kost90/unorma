"""Compares the two sheets, which hold the same links in both directions."""

from collections import Counter
from collections.abc import Iterable, Set

from kved_table_parser.constants import (
    ONLY_IN_MAIN,
    ONLY_IN_REVERSE,
    REVERSE_KIND_ERRORS,
    UNLINKED_NACE_CLASSES,
)
from kved_table_parser.parse import NO_CODE, clean_title
from kved_table_parser.sources import TableRow

type Pair = tuple[str, str]


def merge_sheets(
    main: Iterable[TableRow],
    reverse: Iterable[TableRow],
    *,
    only_in_main: Set[Pair] = ONLY_IN_MAIN,
    only_in_reverse: Set[Pair] = ONLY_IN_REVERSE,
    reverse_kind_errors: Set[Pair] = REVERSE_KIND_ERRORS,
    unlinked_classes: Set[str] = UNLINKED_NACE_CLASSES,
) -> list[TableRow]:
    """The main sheet plus the links that only the reverse one has.

    Raises when the sheets differ in anything but the known places. Descriptions are not compared:
    in the reverse sheet some of them are shifted to a wrong row.
    """
    result = list(main)
    main_rows = _by_pair("main", result)
    reverse_rows = _by_pair("reverse", reverse)

    missing = main_rows.keys() - reverse_rows.keys()
    extra = reverse_rows.keys() - main_rows.keys()
    common = main_rows.keys() & reverse_rows.keys()
    kinds = {
        pair for pair in common if main_rows[pair].kind.strip() != reverse_rows[pair].kind.strip()
    }
    titles = {pair for pair in common if _titles(main_rows[pair]) != _titles(reverse_rows[pair])}
    for name, found, expected in (
        ("Links only in the main sheet", missing, only_in_main),
        ("Links only in the reverse sheet", extra, only_in_reverse),
        ("Links with different types of change", kinds, reverse_kind_errors),
        ("Links with different titles", titles, frozenset[Pair]()),
    ):
        if found != expected:
            raise ValueError(f"{name}: {sorted(found)}, expected {sorted(expected)}")
    result += [reverse_rows[pair] for pair in sorted(extra)]

    # New classes without an old code. They give no link, so nothing later would check them.
    unlinked = {row.nace_code.strip(): row for row in result if row.kved_code.strip() == NO_CODE}
    if unlinked.keys() != unlinked_classes:
        raise ValueError(
            f"New classes marked as having no old code: {sorted(unlinked)}, "
            f"expected {sorted(unlinked_classes)}"
        )
    for code, row in unlinked.items():
        if row.kind.strip() != NO_CODE:
            raise ValueError(f"{code} has no old code, but has a type of change: {row.kind!r}")
    return result


def _by_pair(sheet: str, rows: Iterable[TableRow]) -> dict[Pair, TableRow]:
    rows = list(rows)
    repeated = [pair for pair, times in Counter(map(_pair, rows)).items() if times > 1]
    if repeated:
        raise ValueError(f"Repeated links in the {sheet} sheet: {sorted(repeated)}")
    return {_pair(row): row for row in rows}


def _titles(row: TableRow) -> tuple[str, str]:
    return clean_title(row.kved_title), clean_title(row.nace_title)


def _pair(row: TableRow) -> Pair:
    return row.kved_code.strip(), row.nace_code.strip()
