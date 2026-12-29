"""Checks on the real files in data/."""

import pytest

from kved_table_parser.constants import OUTPUT_PATH
from kved_table_parser.main import load_classifier, to_json
from kved_table_parser.models import Classifier


@pytest.fixture(scope="module")
def classifier() -> Classifier:
    return load_classifier()


def test_counts(classifier: Classifier) -> None:
    assert len(classifier.kved_codes) == 615
    assert len(classifier.nace_codes) == 1047
    assert len(classifier.links) == 976


def test_code_from_a_formula_is_read(classifier: Classifier) -> None:
    kinds = {
        link.nace_code: link.mapping_kind for link in classifier.links if link.kved_code == "23.70"
    }
    assert kinds == {"23.70": "many-to-many", "31.00": "many-to-many"}


def test_link_missing_in_the_main_sheet_is_added(classifier: Classifier) -> None:
    links = {link.nace_code: link for link in classifier.links if link.kved_code == "45.40"}
    assert len(links) == 8
    assert links["95.32"].mapping_kind == "many-to-many"
    assert links["95.32"].moved_activities is not None


def test_glued_activities_are_split(classifier: Classifier) -> None:
    [link] = [x for x in classifier.links if (x.kved_code, x.nace_code) == ("41.20", "41.00")]
    assert "\n- будівництво повітряних будівель" in (link.moved_activities or "")


def test_class_title_comes_from_the_newer_sheet(classifier: Classifier) -> None:
    titles = {item.code: item.title for item in classifier.nace_codes}
    assert titles["23.66"] == "Виробництво інших виробів із бетону, цементу та гіпсу"


def test_generated_json_is_up_to_date(classifier: Classifier) -> None:
    # Fails after an edit by hand, or when the parser has changed: run `uv run kved-table-parser`.
    assert OUTPUT_PATH.read_text(encoding="utf-8") == to_json(classifier)
