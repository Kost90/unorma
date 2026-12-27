"""The shape of classifier.json. The Zod twin is packages/shared/schemas/classifier.ts."""

from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, StringConstraints
from pydantic.alias_generators import to_camel

ClassCode = Annotated[str, StringConstraints(pattern=r"^[0-9]{2}\.[0-9]{2}$")]
NonEmpty = Annotated[str, StringConstraints(min_length=1)]
NaceLevel = Literal["section", "division", "group", "class"]
LinkKind = Literal["one-to-one", "many-to-one", "one-to-many", "many-to-many"]


class Model(BaseModel):
    model_config = ConfigDict(
        frozen=True, extra="forbid", alias_generator=to_camel, populate_by_name=True
    )


class KvedCode(Model):
    code: ClassCode
    title: NonEmpty


class NaceCode(Model):
    code: NonEmpty
    level: NaceLevel
    parent_code: str | None
    title: NonEmpty


class Link(Model):
    kved_code: ClassCode
    nace_code: ClassCode
    mapping_kind: LinkKind
    moved_activities: NonEmpty | None


class Classifier(Model):
    kved_codes: list[KvedCode]
    nace_codes: list[NaceCode]
    links: list[Link]
