import edr_import


def test_package_exposes_main() -> None:
    assert callable(edr_import.main)
