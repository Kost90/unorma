import re
from collections import Counter, defaultdict
from collections.abc import Iterable, Set

from kved_table_parser.constants import SINGLE_LINK_SPLITS, UNLINKED_NACE_CLASSES
from kved_table_parser.models import Classifier, NaceLevel

NACE_FORMATS: dict[NaceLevel, str] = {
    "section": r"[A-Z]",
    "division": r"[0-9]{2}",
    "group": r"[0-9]{2}\.[0-9]",
    "class": r"[0-9]{2}\.[0-9]{2}",
}


def find_errors(
    classifier: Classifier,
    unlinked_classes: Set[str] = UNLINKED_NACE_CLASSES,
    single_link_splits: Set[str] = SINGLE_LINK_SPLITS,
) -> list[str]:
    errors: list[str] = []
    kved = {item.code for item in classifier.kved_codes}
    classes = {item.code for item in classifier.nace_codes if item.level == "class"}

    errors += _repeated("КВЕД code", (item.code for item in classifier.kved_codes))
    errors += _repeated("NACE code", (item.code for item in classifier.nace_codes))
    errors += _repeated("link", ((link.kved_code, link.nace_code) for link in classifier.links))

    seen: set[str] = set()
    for item in classifier.nace_codes:
        if not re.fullmatch(NACE_FORMATS[item.level], item.code):
            errors.append(f"NACE {item.code}: wrong format for a {item.level}")
        if item.level != "section" and item.parent_code not in seen:
            errors.append(f"NACE {item.code}: parent {item.parent_code} does not come before it")
        seen.add(item.code)

    kinds: defaultdict[str, set[str]] = defaultdict(set)
    for link in classifier.links:
        kinds[link.kved_code].add(link.mapping_kind)
        if link.kved_code not in kved:
            errors.append(f"Link to an unknown КВЕД code {link.kved_code}")
        if link.nace_code not in classes:
            errors.append(f"Link to an unknown NACE class {link.nace_code}")
    errors += [
        f"КВЕД {code}: several types of change {sorted(values)}"
        for code, values in kinds.items()
        if len(values) > 1
    ]

    # "1:n" and "n:m" promise several new codes, "1:1" and "n:1" only one.
    link_counts = Counter(link.kved_code for link in classifier.links)
    splits = {
        link.kved_code
        for link in classifier.links
        if link.mapping_kind in ("one-to-many", "many-to-many")
    }
    wrong_counts = {code for code, links in link_counts.items() if (links > 1) != (code in splits)}
    if wrong_counts != single_link_splits:
        errors.append(
            f"Codes whose type of change does not fit the number of links: {sorted(wrong_counts)}, "
            f"expected {sorted(single_link_splits)}. Check them and update SINGLE_LINK_SPLITS"
        )

    unlinked = classes - {link.nace_code for link in classifier.links}
    if unlinked != unlinked_classes:
        errors.append(
            f"NACE classes without an old code: {sorted(unlinked)}, expected "
            f"{sorted(unlinked_classes)}. Check them and update UNLINKED_NACE_CLASSES"
        )
    return errors


def _repeated(name: str, keys: Iterable[object]) -> list[str]:
    return [f"Repeated {name}: {key}" for key, times in Counter(keys).items() if times > 1]
