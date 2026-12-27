from pathlib import Path

PROJECT_DIR = Path(__file__).resolve().parents[2]
XLSX_PATH = PROJECT_DIR / "data" / "tv_nace_2.1ua_24.11.2026.xlsx"
CSV_PATH = PROJECT_DIR / "data" / "nace2.1-ua_hierarchy_8.10.2026.csv"
OUTPUT_PATH = PROJECT_DIR.parents[1] / "packages" / "shared" / "data" / "classifier.json"

# Both sheets hold the same links. The main one has all the changes listed in "Зміни", the reverse
# one misses some, so it is only used to check the main sheet and to add the link it lacks.
MAIN_SHEET = "КВЕД2010-NACE 2.1-UA"
REVERSE_SHEET = "NACE 2.1-UA-КВЕД2010"

# Known differences between the sheets. Any other one stops the parser.
ONLY_IN_MAIN = frozenset({("46.43", "46.49")})
ONLY_IN_REVERSE = frozenset({("45.40", "95.32")})
# "Зміни" confirms the type in the main sheet.
REVERSE_KIND_ERRORS = frozenset({("23.42", "31.00")})

# Classes that no old code leads to. The table says that 46.89 has no match.
UNLINKED_NACE_CLASSES = frozenset({"46.89"})

# Old codes with a single link whose type of change says that they split (n:m in both sheets).
SINGLE_LINK_SPLITS = frozenset({"26.20"})
