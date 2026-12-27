"""Reads the two source files as they are, without cleaning."""

import csv
from pathlib import Path
from typing import NamedTuple

from openpyxl import load_workbook

from kved_table_parser.constants import MAIN_SHEET, REVERSE_SHEET

KVED_HEADER = "КВЕД-2010 (NACE Rev. 2)"
NACE_HEADER = "NACE 2.1-UA"
MOVED_ACTIVITIES_HEADER = "Опис видів діяльності, що перерозподіляються"
HIERARCHY_HEADER = ["Section", "Division", "Group", "Class", "Name_UK"]


class TableRow(NamedTuple):
    row: int
    kved_code: str
    kved_title: str
    nace_code: str
    nace_title: str
    kind: str
    moved_activities: str


class HierarchyRow(NamedTuple):
    line: int
    section: str
    division: str
    group: str
    class_: str
    title: str


def read_main_sheet(path: Path) -> list[TableRow]:
    return [TableRow(*row) for row in _read_sheet(path, MAIN_SHEET, KVED_HEADER, NACE_HEADER)]


def read_reverse_sheet(path: Path) -> list[TableRow]:
    """The same rows, with the new code first in the sheet."""
    return [
        TableRow(number, kved_code, kved_title, nace_code, nace_title, kind, moved)
        for number, nace_code, nace_title, kved_code, kved_title, kind, moved in _read_sheet(
            path, REVERSE_SHEET, NACE_HEADER, KVED_HEADER
        )
    ]


def _read_sheet(
    path: Path, name: str, left: str, right: str
) -> list[tuple[int, str, str, str, str, str, str]]:
    # data_only: one code in the sheet is a formula, take its saved value.
    workbook = load_workbook(path, read_only=True, data_only=True)
    try:
        sheet = workbook[name]
        rows = [
            [_text(value, number) for value in values]
            for number, values in enumerate(
                sheet.iter_rows(min_col=1, max_col=6, values_only=True), start=1
            )
        ]
    finally:
        workbook.close()

    header = [[cell.strip() for cell in row] for row in rows[:2]]
    if header != [
        [left, "", right, "", "Тип зміни", MOVED_ACTIVITIES_HEADER],
        ["Код", "Назва", "Код", "Назва", "", ""],
    ]:
        raise ValueError(f"The columns of the sheet {name} have changed: {header}")
    return [
        (number, a, b, c, d, e, f)
        for number, (a, b, c, d, e, f) in enumerate(rows[2:], start=3)
        if any(map(str.strip, (a, b, c, d, e, f)))
    ]


def _text(value: object, row: int) -> str:
    if value is None:
        return ""
    # A number has already lost its zeros: "01.10" would be 1.1.
    if not isinstance(value, str):
        raise ValueError(f"Row {row}: expected text, got {value!r}")
    return value


def read_hierarchy(path: Path) -> list[HierarchyRow]:
    with path.open(encoding="utf-8-sig", newline="") as file:
        reader = csv.reader(file)
        header = next(reader)
        if header != HIERARCHY_HEADER:
            raise ValueError(f"The columns of the CSV have changed: {header}")
        return [HierarchyRow(reader.line_num, *row) for row in reader]
