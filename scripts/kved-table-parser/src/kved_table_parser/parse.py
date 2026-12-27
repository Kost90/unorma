"""Pure functions: source rows in, classifier out."""

import re
from collections.abc import Sequence

from kved_table_parser.models import Classifier, KvedCode, Link, LinkKind, NaceCode, NaceLevel
from kved_table_parser.sources import HierarchyRow, TableRow

LINK_KINDS: dict[str, LinkKind] = {
    "1:1": "one-to-one",
    "n:1": "many-to-one",
    "1:n": "one-to-many",
    "n:m": "many-to-many",
}
NO_CODE = "-"


def clean_title(text: str) -> str:
    return _unify_apostrophes(" ".join(text.split()))


def clean_description(text: str) -> str | None:
    """One activity per line. None when nothing is left."""
    # In some cells a long run of spaces stands for a line break.
    text = re.sub(r"[ \xa0]{4,}(?=-)|\s+(?=•)", "\n", text)
    # Stray quote before an item: "'- виробництво …".
    text = re.sub(r"""^\s*["'`](?=\s*-)""", "", text, flags=re.MULTILINE)
    # "-item" and "- item" are mixed in the source.
    text = re.sub(r"^\s*-(?=\S)", "- ", text, flags=re.MULTILINE)
    # The closing half of a stray quote that was removed above.
    if text.count('"') % 2 == 1:
        text = re.sub(r'"\s*$', "", text)
    lines = (" ".join(line.split()) for line in text.splitlines())
    return _unify_apostrophes("\n".join(line for line in lines if line)) or None


def _unify_apostrophes(text: str) -> str:
    return re.sub(r"(?<=[^\W\d_])['`ʼ’](?=[^\W\d_])", "’", text)


def build_classifier(table: Sequence[TableRow], hierarchy: Sequence[HierarchyRow]) -> Classifier:
    kved_titles: dict[str, str] = {}
    nace_titles: dict[str, str] = {}
    links: list[Link] = []
    for row in table:
        kved_code, nace_code = row.kved_code.strip(), row.nace_code.strip()
        _add_title(nace_titles, nace_code, row.nace_title, row.row)
        # A new class without an old code: not a link.
        if kved_code == NO_CODE:
            continue
        _add_title(kved_titles, kved_code, row.kved_title, row.row)
        kind = LINK_KINDS.get(row.kind.strip())
        if kind is None:
            raise ValueError(f"Row {row.row}: unknown type of change {row.kind!r}")
        links.append(
            Link(
                kved_code=kved_code,
                nace_code=nace_code,
                mapping_kind=kind,
                moved_activities=clean_description(row.moved_activities),
            )
        )
    return Classifier(
        kved_codes=[KvedCode(code=code, title=kved_titles[code]) for code in sorted(kved_titles)],
        nace_codes=_build_nace_codes(hierarchy, nace_titles),
        links=sorted(links, key=lambda link: (link.kved_code, link.nace_code)),
    )


def _add_title(titles: dict[str, str], code: str, raw_title: str, row: int) -> None:
    title = clean_title(raw_title)
    if titles.setdefault(code, title) != title:
        raise ValueError(f"Row {row}: {code} has two titles: {titles[code]!r} and {title!r}")


def _build_nace_codes(
    hierarchy: Sequence[HierarchyRow], class_titles: dict[str, str]
) -> list[NaceCode]:
    """Keeps the order of the CSV: a parent always comes before its children."""
    codes: list[NaceCode] = []
    section: str | None = None
    for row in hierarchy:
        level, code = _level_and_code(row)
        parent_code: str | None
        match level:
            case "section":
                parent_code = None
                section = code
            case "division":
                parent_code = section
            case "group":
                parent_code = code[:2]
            case "class":
                parent_code = code[:4]
        title = clean_title(row.title)
        if level == "class":
            # The sheet is newer than the CSV.
            title = class_titles.get(code, title)
        codes.append(NaceCode(code=code, level=level, parent_code=parent_code, title=title))
    return codes


def _level_and_code(row: HierarchyRow) -> tuple[NaceLevel, str]:
    cells: tuple[tuple[NaceLevel, str], ...] = (
        ("section", row.section.strip()),
        ("division", row.division.strip()),
        ("group", row.group.strip()),
        ("class", row.class_.strip()),
    )
    filled = [cell for cell in cells if cell[1]]
    if len(filled) != 1:
        raise ValueError(f"CSV line {row.line}: expected one code, got {filled}")
    return filled[0]
