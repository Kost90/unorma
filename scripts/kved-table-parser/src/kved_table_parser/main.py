from kved_table_parser.constants import CSV_PATH, OUTPUT_PATH, XLSX_PATH
from kved_table_parser.corrections import apply_corrections
from kved_table_parser.models import Classifier
from kved_table_parser.parse import build_classifier
from kved_table_parser.reconcile import merge_sheets
from kved_table_parser.sources import read_hierarchy, read_main_sheet, read_reverse_sheet
from kved_table_parser.validate import find_errors


def load_classifier() -> Classifier:
    """Builds the classifier from the files in data/. Raises if anything looks wrong."""
    table = merge_sheets(read_main_sheet(XLSX_PATH), read_reverse_sheet(XLSX_PATH))
    classifier = build_classifier(apply_corrections(table), read_hierarchy(CSV_PATH))
    errors = find_errors(classifier)
    if errors:
        raise ValueError("The classifier is invalid:\n" + "\n".join(errors))
    return classifier


def to_json(classifier: Classifier) -> str:
    return classifier.model_dump_json(by_alias=True, indent=2) + "\n"


def main() -> None:
    classifier = load_classifier()
    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT_PATH.write_text(to_json(classifier), encoding="utf-8", newline="\n")
    print(f"Wrote {OUTPUT_PATH}")
    print(
        f"{len(classifier.kved_codes)} old codes, {len(classifier.nace_codes)} new codes, "
        f"{len(classifier.links)} links"
    )
