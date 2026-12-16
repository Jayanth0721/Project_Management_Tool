"""Issue Management schemas: IssueLink, IssueWatcher, IssueTemplate, CustomField, IssueFieldValue, BulkEdit"""

from uuid import UUID
from datetime import datetime
from typing import Any, Literal
from pydantic import BaseModel, field_validator


# ── Issue Links ───────────────────────────────────────────────────────────────

LinkType = Literal["blocks", "blocked_by", "duplicates", "is_duplicated_by", "relates_to", "clones"]


class IssueLinkCreate(BaseModel):
    target_issue_id: UUID
    link_type: LinkType


class IssueLinkOut(BaseModel):
    id: UUID
    source_issue_id: UUID
    target_issue_id: UUID
    link_type: str
    created_by: UUID | None = None
    created_at: datetime | None = None

    model_config = {"from_attributes": True}


# ── Issue Watchers ────────────────────────────────────────────────────────────

class WatcherOut(BaseModel):
    issue_id: UUID
    user_id: UUID
    created_at: datetime | None = None

    model_config = {"from_attributes": True}


class WatchStatusOut(BaseModel):
    watching: bool
    watcher_count: int


# ── Issue Templates ───────────────────────────────────────────────────────────

class IssueTemplateCreate(BaseModel):
    name: str
    description: str | None = None
    issue_type_id: UUID | None = None
    priority_id: UUID | None = None
    summary_template: str | None = None
    description_template: str | None = None


class IssueTemplateOut(BaseModel):
    id: UUID
    project_id: UUID
    name: str
    description: str | None = None
    issue_type_id: UUID | None = None
    priority_id: UUID | None = None
    summary_template: str | None = None
    description_template: str | None = None
    created_by: UUID | None = None
    created_at: datetime | None = None

    model_config = {"from_attributes": True}


# ── Custom Fields ─────────────────────────────────────────────────────────────

FieldType = Literal["text", "number", "date", "dropdown", "checkbox", "url"]


class CustomFieldCreate(BaseModel):
    name: str
    field_type: FieldType
    options: list[str] | None = None  # for dropdown
    is_required: bool = False


class CustomFieldOut(BaseModel):
    id: UUID
    workspace_id: UUID
    name: str
    field_type: str
    options: list[str] | None = None
    is_required: bool
    created_at: datetime | None = None

    model_config = {"from_attributes": True}

    @classmethod
    def model_validate(cls, obj: Any, **kwargs):
        if hasattr(obj, "get_options") and obj.options:
            obj.options = obj.get_options()  # type: ignore
        return super().model_validate(obj, **kwargs)


# ── Issue Field Values ────────────────────────────────────────────────────────

class IssueFieldValueSet(BaseModel):
    field_id: UUID
    value: Any  # str | float | date string depending on field type


class IssueFieldValueOut(BaseModel):
    id: UUID
    issue_id: UUID
    field_id: UUID
    value_text: str | None = None
    value_number: float | None = None
    value_date: datetime | None = None

    model_config = {"from_attributes": True}


# ── Bulk Edit ─────────────────────────────────────────────────────────────────

class BulkEditRequest(BaseModel):
    issue_ids: list[UUID]
    status_id: UUID | None = None
    assignee_id: UUID | None = None
    priority_id: UUID | None = None
    sprint_id: UUID | None = None
    resolution: str | None = None

    @field_validator("issue_ids")
    @classmethod
    def at_least_one(cls, v: list) -> list:
        if len(v) == 0:
            raise ValueError("issue_ids must not be empty")
        if len(v) > 100:
            raise ValueError("Cannot bulk edit more than 100 issues at once")
        return v
