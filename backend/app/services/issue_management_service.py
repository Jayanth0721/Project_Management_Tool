"""Issue Management services: links, watchers, templates, custom fields, bulk edit, @mentions"""

from uuid import UUID
from datetime import datetime
from typing import Any
import json
import re

from sqlalchemy import select, delete
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.issue_management import (
    IssueLink, IssueWatcher, IssueTemplate,
    CustomField, IssueFieldValue,
)
from app.models.project import Issue
from app.models.activity import Notification


# ── Issue Links ───────────────────────────────────────────────────────────────

async def create_issue_link(
    db: AsyncSession,
    source_issue_id: UUID,
    target_issue_id: UUID,
    link_type: str,
    created_by: UUID,
) -> IssueLink:
    if link_type not in IssueLink.LINK_TYPES:
        raise ValueError(f"Invalid link_type. Must be one of: {IssueLink.LINK_TYPES}")
    link = IssueLink(
        source_issue_id=source_issue_id,
        target_issue_id=target_issue_id,
        link_type=link_type,
        created_by=created_by,
    )
    db.add(link)
    await db.commit()
    await db.refresh(link)
    return link


async def get_links_for_issue(db: AsyncSession, issue_id: UUID) -> list[IssueLink]:
    result = await db.execute(
        select(IssueLink).where(
            (IssueLink.source_issue_id == issue_id) |
            (IssueLink.target_issue_id == issue_id)
        )
    )
    return list(result.scalars().all())


async def delete_issue_link(db: AsyncSession, link_id: UUID) -> None:
    link = await db.get(IssueLink, link_id)
    if link:
        await db.delete(link)
        await db.commit()


# ── Issue Watchers ────────────────────────────────────────────────────────────

async def add_watcher(db: AsyncSession, issue_id: UUID, user_id: UUID) -> IssueWatcher:
    existing = await db.get(IssueWatcher, (issue_id, user_id))
    if existing:
        return existing
    watcher = IssueWatcher(issue_id=issue_id, user_id=user_id)
    db.add(watcher)
    await db.commit()
    return watcher


async def remove_watcher(db: AsyncSession, issue_id: UUID, user_id: UUID) -> None:
    watcher = await db.get(IssueWatcher, (issue_id, user_id))
    if watcher:
        await db.delete(watcher)
        await db.commit()


async def get_watchers(db: AsyncSession, issue_id: UUID) -> list[IssueWatcher]:
    result = await db.execute(
        select(IssueWatcher).where(IssueWatcher.issue_id == issue_id)
    )
    return list(result.scalars().all())


async def is_watching(db: AsyncSession, issue_id: UUID, user_id: UUID) -> bool:
    w = await db.get(IssueWatcher, (issue_id, user_id))
    return w is not None


# ── Issue Templates ───────────────────────────────────────────────────────────

async def create_template(
    db: AsyncSession, project_id: UUID, data: dict, created_by: UUID
) -> IssueTemplate:
    tpl = IssueTemplate(
        project_id=project_id,
        name=data["name"],
        description=data.get("description"),
        issue_type_id=data.get("issue_type_id"),
        priority_id=data.get("priority_id"),
        summary_template=data.get("summary_template"),
        description_template=data.get("description_template"),
        created_by=created_by,
    )
    db.add(tpl)
    await db.commit()
    await db.refresh(tpl)
    return tpl


async def get_templates(db: AsyncSession, project_id: UUID) -> list[IssueTemplate]:
    result = await db.execute(
        select(IssueTemplate).where(IssueTemplate.project_id == project_id)
    )
    return list(result.scalars().all())


async def delete_template(db: AsyncSession, template_id: UUID) -> None:
    tpl = await db.get(IssueTemplate, template_id)
    if tpl:
        await db.delete(tpl)
        await db.commit()


# ── Custom Fields ─────────────────────────────────────────────────────────────

async def create_custom_field(
    db: AsyncSession, workspace_id: UUID, data: dict
) -> CustomField:
    if data["field_type"] not in CustomField.FIELD_TYPES:
        raise ValueError(f"Invalid field_type. Must be one of: {CustomField.FIELD_TYPES}")
    field = CustomField(
        workspace_id=workspace_id,
        name=data["name"],
        field_type=data["field_type"],
        options=json.dumps(data["options"]) if data.get("options") else None,
        is_required=data.get("is_required", False),
    )
    db.add(field)
    await db.commit()
    await db.refresh(field)
    return field


async def get_custom_fields(db: AsyncSession, workspace_id: UUID) -> list[CustomField]:
    result = await db.execute(
        select(CustomField).where(CustomField.workspace_id == workspace_id)
    )
    return list(result.scalars().all())


async def delete_custom_field(db: AsyncSession, field_id: UUID) -> None:
    field = await db.get(CustomField, field_id)
    if field:
        await db.delete(field)
        await db.commit()


# ── Issue Field Values ────────────────────────────────────────────────────────

async def set_field_value(
    db: AsyncSession, issue_id: UUID, field_id: UUID, value: Any
) -> IssueFieldValue:
    existing = await db.execute(
        select(IssueFieldValue).where(
            IssueFieldValue.issue_id == issue_id,
            IssueFieldValue.field_id == field_id,
        )
    )
    fv = existing.scalar_one_or_none()
    if fv is None:
        fv = IssueFieldValue(issue_id=issue_id, field_id=field_id)
        db.add(fv)

    field = await db.get(CustomField, field_id)
    if field:
        if field.field_type == "number":
            fv.value_number = float(value) if value is not None else None
        elif field.field_type == "date":
            fv.value_date = datetime.fromisoformat(value) if value else None
        else:
            fv.value_text = str(value) if value is not None else None

    await db.commit()
    await db.refresh(fv)
    return fv


async def get_field_values(db: AsyncSession, issue_id: UUID) -> list[IssueFieldValue]:
    result = await db.execute(
        select(IssueFieldValue).where(IssueFieldValue.issue_id == issue_id)
    )
    return list(result.scalars().all())


# ── Bulk Edit ─────────────────────────────────────────────────────────────────

async def bulk_update_issues(
    db: AsyncSession, issue_ids: list[UUID], updates: dict
) -> list[Issue]:
    """Apply the same field updates to multiple issues atomically."""
    ALLOWED = {"status_id", "assignee_id", "priority_id", "sprint_id", "resolution"}
    safe = {k: v for k, v in updates.items() if k in ALLOWED}
    if not safe:
        return []

    result = await db.execute(select(Issue).where(Issue.id.in_(issue_ids)))
    issues = list(result.scalars().all())
    for issue in issues:
        for field, val in safe.items():
            setattr(issue, field, val)
    await db.commit()
    for issue in issues:
        await db.refresh(issue)
    return issues


# ── @Mention Parser ───────────────────────────────────────────────────────────

_MENTION_RE = re.compile(r"@([a-zA-Z0-9_\.\-]+)")


def extract_mentions(text: str) -> list[str]:
    """Return list of @usernames found in text."""
    return _MENTION_RE.findall(text or "")


async def notify_mentions(
    db: AsyncSession,
    text: str,
    issue_id: UUID,
    triggered_by: UUID,
    workspace_id: UUID,
) -> None:
    """Create a notification for every @mentioned username in the text."""
    from app.models.user import User
    from app.models.workspace import WorkspaceMember

    usernames = extract_mentions(text)
    if not usernames:
        return

    for username in set(usernames):
        # Resolve username → user_id (try email prefix or full_name match)
        user_result = await db.execute(
            select(User).where(User.email.startswith(username))
        )
        user = user_result.scalar_one_or_none()
        if user is None or user.id == triggered_by:
            continue

        notif = Notification(
            user_id=user.id,
            workspace_id=workspace_id,
            kind="mention",
            payload=json.dumps({"issue_id": str(issue_id), "triggered_by": str(triggered_by)}),
        )
        db.add(notif)

    await db.commit()
