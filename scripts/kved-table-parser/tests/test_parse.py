import pytest

from kved_table_parser.corrections import TextCorrection, apply_corrections
from kved_table_parser.models import Classifier, KvedCode, Link, NaceCode
from kved_table_parser.parse import build_classifier, clean_description, clean_title
from kved_table_parser.reconcile import merge_sheets
from kved_table_parser.sources import HierarchyRow, TableRow
from kved_table_parser.validate import find_errors

HIERARCHY = [
    HierarchyRow(2, "A", "", "", "", "Розділ"),
    HierarchyRow(3, "", "01", "", "", "Підрозділ"),
    HierarchyRow(4, "", "", "01.1", "", "Група"),
    HierarchyRow(5, "", "", "", "01.11", "Стара назва"),
    HierarchyRow(6, "", "", "", "01.12", "Лише в CSV"),
]


def table_row(
    kved: str = "01.11",
    nace: str = "01.11",
    kind: str = "1:1",
    moved: str = "",
    title: str = "Нова",
) -> TableRow:
    return TableRow(3, kved, "Код", nace, title, kind, moved)


@pytest.mark.parametrize(
    ("raw", "cleaned"),
    [
        ("Вирощування  інших культур ", "Вирощування інших культур"),
        ("Торгівля м'ясом", "Торгівля м’ясом"),
        ("Поводження\xa0з відходами", "Поводження з відходами"),
    ],
)
def test_clean_title(raw: str, cleaned: str) -> None:
    assert clean_title(raw) == cleaned


@pytest.mark.parametrize(
    ("raw", "cleaned"),
    [
        ("", None),
        (" \n ", None),
        ('"- перше\n- друге', "- перше\n- друге"),
        ("`- перше\n'- друге\n-третє", "- перше\n- друге\n- третє"),
        ('"- перше\n- друге"', "- перше\n- друге"),
        ('- кошти ("народне фінансування")', '- кошти ("народне фінансування")'),
        ("- перше          - друге    • третє", "- перше\n- друге\n• третє"),
        ("- перше • друге", "- перше\n• друге"),
        ("- перше    \n\n -  друге", "- перше\n- друге"),
        ("- дерев'яні плити - це плити", "- дерев’яні плити - це плити"),
    ],
)
def test_clean_description(raw: str, cleaned: str | None) -> None:
    assert clean_description(raw) == cleaned


def test_builds_levels_parents_and_links() -> None:
    result = build_classifier([table_row(kind="n:m", moved="- a")], HIERARCHY)
    assert [(c.code, c.level, c.parent_code) for c in result.nace_codes] == [
        ("A", "section", None),
        ("01", "division", "A"),
        ("01.1", "group", "01"),
        ("01.11", "class", "01.1"),
        ("01.12", "class", "01.1"),
    ]
    assert result.links == [
        Link(
            kved_code="01.11",
            nace_code="01.11",
            mapping_kind="many-to-many",
            moved_activities="- a",
        )
    ]


def test_class_titles_come_from_the_sheet_first() -> None:
    result = build_classifier([table_row()], HIERARCHY)
    assert [c.title for c in result.nace_codes[-2:]] == ["Нова", "Лише в CSV"]


def test_a_class_without_an_old_code_is_not_a_link() -> None:
    result = build_classifier([table_row(kved=" -", kind=" -")], HIERARCHY)
    assert result.links == []
    assert result.kved_codes == []
    assert result.nace_codes[3].title == "Нова"


@pytest.mark.parametrize(
    "rows",
    [
        [table_row(kind="2:1")],
        [table_row(kved="1.11")],
        [table_row(kved="")],
        [table_row(), table_row(kved="01.12", title="Інша назва")],
    ],
)
def test_rejects_bad_rows(rows: list[TableRow]) -> None:
    with pytest.raises(ValueError):
        build_classifier(rows, HIERARCHY)


def test_correction_replaces_the_typo_and_fails_when_it_is_gone() -> None:
    fix = TextCorrection("01.11", "01.11", "Gтекст", "текст")
    fixed = apply_corrections([table_row(moved="- Gтекст")], [fix])
    assert fixed[0].moved_activities == "- текст"
    with pytest.raises(ValueError, match="no longer matches"):
        apply_corrections(fixed, [fix])


def classifier(links: list[Link], nace_codes: list[NaceCode] | None = None) -> Classifier:
    built = build_classifier([], HIERARCHY)
    return Classifier(
        kved_codes=[KvedCode(code="01.11", title="Код")],
        nace_codes=built.nace_codes if nace_codes is None else nace_codes,
        links=links,
    )


LINK = Link(kved_code="01.11", nace_code="01.11", mapping_kind="one-to-one", moved_activities=None)


def test_find_errors() -> None:
    def errors(
        links: list[Link],
        unlinked: set[str],
        single: set[str] | None = None,
        codes: list[NaceCode] | None = None,
    ) -> str:
        return "\n".join(find_errors(classifier(links, codes), unlinked, single or set()))

    assert errors([LINK], {"01.12"}) == ""
    assert "Repeated link" in errors([LINK, LINK], {"01.12"})
    assert "without an old code" in errors([LINK], set())
    unknown_kved = LINK.model_copy(update={"kved_code": "99.99"})
    assert "unknown КВЕД" in errors([LINK, unknown_kved], {"01.12"})
    unknown_nace = LINK.model_copy(update={"nace_code": "99.99"})
    assert "unknown NACE" in errors([LINK, unknown_nace], {"01.12"})
    other_kind = LINK.model_copy(update={"nace_code": "01.12", "mapping_kind": "many-to-many"})
    assert "several types" in errors([LINK, other_kind], set())
    orphan = NaceCode(code="02.1", level="group", parent_code="02", title="t")
    assert "parent 02" in errors([LINK], {"01.12"}, codes=[*classifier([]).nace_codes, orphan])

    split = LINK.model_copy(update={"mapping_kind": "one-to-many"})
    assert "number of links" in errors([split], {"01.12"})
    assert errors([split], {"01.12"}, {"01.11"}) == ""
    second = LINK.model_copy(update={"nace_code": "01.12"})
    assert "number of links" in errors([LINK, second], set())


def test_merge_adds_a_known_missing_link_and_rejects_other_differences() -> None:
    def merge(
        main: list[TableRow],
        reverse: list[TableRow],
        *known: tuple[str, str],
        unlinked: frozenset[str] = frozenset(),
    ) -> list[TableRow]:
        return merge_sheets(
            main,
            reverse,
            only_in_main=frozenset(),
            only_in_reverse=frozenset(known),
            reverse_kind_errors=frozenset(),
            unlinked_classes=unlinked,
        )

    row, extra = table_row(), table_row(nace="01.12")
    assert merge([row], [extra, row], ("01.11", "01.12")) == [row, extra]
    with pytest.raises(ValueError, match="only in the reverse"):
        merge([row], [extra, row])
    with pytest.raises(ValueError, match="only in the main"):
        merge([row, extra], [row])
    with pytest.raises(ValueError, match="different types"):
        merge([row], [table_row(kind="n:m")])
    with pytest.raises(ValueError, match="different titles"):
        merge([row], [table_row(title="Інша")])
    assert merge([row], [table_row(title=" Нова  ")]) == [row]

    with pytest.raises(ValueError, match="Repeated links in the main"):
        merge([row, row], [row])
    # The description of this link goes into the JSON, so a second row must not replace it.
    wrong = table_row(nace="01.12", moved="- wrong")
    with pytest.raises(ValueError, match="Repeated links in the reverse"):
        merge([row], [row, extra, wrong], ("01.11", "01.12"))

    new = table_row(kved=" -", nace="01.12", kind=" -")
    new_classes = frozenset({"01.12"})
    assert merge([row, new], [new, row], unlinked=new_classes) == [row, new]
    with pytest.raises(ValueError, match="no old code"):
        merge([row, new], [row, new])
    with pytest.raises(ValueError, match="no old code"):
        merge([row], [row], unlinked=new_classes)
    typed = table_row(kved="-", nace="01.12", kind="1:1")
    with pytest.raises(ValueError, match="type of change"):
        merge([typed], [typed], unlinked=new_classes)
