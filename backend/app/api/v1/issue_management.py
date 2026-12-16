"""Issue Management API routes — links, watchers, templates, custom fields, bulk edit"""

from uuid import UUID
from typing import Any

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.db.session import get_db
from app.core.security import get_current_user
from app.core.exceptions import NotFoundError, AuthError
from app.models.user import User
from app.models.project import Project, Issue
from app.models.workspace import WorkspaceMember
from app.models.issue_management import CustomField
from app.schemas.issue_management import (
    IssueLinkCreate, IssueLinkOut,
    WatcherOut, WatchStatusOut,
    IssueTemplateCreate, IssueTemplateOut,
    CustomFieldCreate, CustomFieldOut,
    IssueFieldValueSet, IssueFieldValueOut,
    BulkEditRequest,
)
from app.schemas.issue import IssueOut
from app.services.issue_management_service import (
    create_issue_link, get_links_for_issue, delete_issue_link,
    add_watcher, remove_watcher, get_watchers, is_watching,
    create_template, get_templates, delete_template,
    create_custom_field, get_custom_fields, delete_custom_field,
    set_field_value, get_field_values,
    bulk_update_issues,
)

router = APIRouter()


# ── Helpers ───────────────────────────────────────────────────────────────────

async def _resolve_issue(issue_id: UUID, db: AsyncSession) -> Issue:
    issue = await db.get(Issue, issue_id)
    if not issue:
        raise NotFoundError("Issue not found")
    return issue


async def _require_member(workspace_id: UUID, user_id: UUID, db: AsyncSession) -> None:
    r = await db.execute(
        select(WorkspaceMember).where(
            WorkspaceMember.workspace_id == workspace_id,
            WorkspaceMember.user_id == user_id,
        )
    )
    if not r.scalar_one_or_none():
        raise AuthError("Not a workspace member")


async def _get_project_workspace(project_id: UUID, db: AsyncSession) -> UUID:
    project = await db.get(Project, project_id)
    if not project:
        raise NotFoundError("Project not found")
    return project.workspace_id


# ══════════════════════════════════════════════════════════════════════════════
# Issue Links
# ══════════════════════════════════════════════════════════════════════════════

@router.post("/issues/{issue_id}/links", response_model=IssueLinkOut, status_code=status.HTTP_201_CREATED)
async def add_link(
    issue_id: UUID,
    body: IssueLinkCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    issue = await _resolve_issue(issue_id, db)
    ws_id = await _get_project_workspace(issue.project_id, db)
    await _require_member(ws_id, current_user.id, db)

    if body.target_issue_id == issue_id:
        raise AuthError("Cannot link an issue to itself")

    target = await _resolve_issue(body.target_issue_id, db)
    link = await create_issue_link(
        db, issue_id, target.id, body.link_type, current_user.id
    )
    return IssueLinkOut.model_validate(link)


@router.get("/issues/{issue_id}/links", response_model=list[IssueLinkOut])
async def list_links(
    issue_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    issue = await _resolve_issue(issue_id, db)
    ws_id = await _get_project_workspace(issue.project_id, db)
    await _require_member(ws_id, current_user.id, db)
    links = await get_links_for_issue(db, issue_id)
    return [IssueLinkOut.model_validate(l) for l in links]


@router.delete("/issues/{issue_id}/links/{link_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_link(
    issue_id: UUID,
    link_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    issue = await _resolve_issue(issue_id, db)
    ws_id = await _get_project_workspace(issue.project_id, db)
    await _require_member(ws_id, current_user.id, db)
    await delete_issue_link(db, link_id)


# ══════════════════════════════════════════════════════════════════════════════
# Watchers
# ══════════════════════════════════════════════════════════════════════════════

@router.get("/issues/{issue_id}/watch", response_model=WatchStatusOut)
async def watch_status(
    issue_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    issue = await _resolve_issue(issue_id, db)
    ws_id = await _get_project_workspace(issue.project_id, db)
    await _require_member(ws_id, current_user.id, db)
    watchers = await get_watchers(db, issue_id)
    watching = any(w.user_id == current_user.id for w in watchers)
    return WatchStatusOut(watching=watching, watcher_count=len(watchers))


@router.post("/issues/{issue_id}/watch", response_model=WatchStatusOut, status_code=status.HTTP_201_CREATED)
async def start_watching(
    issue_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    issue = await _resolve_issue(issue_id, db)
    ws_id = await _get_project_workspace(issue.project_id, db)
    await _require_member(ws_id, current_user.id, db)
    await add_watcher(db, issue_id, current_user.id)
    watchers = await get_watchers(db, issue_id)
    return WatchStatusOut(watching=True, watcher_count=len(watchers))


@router.delete("/issues/{issue_id}/watch", status_code=status.HTTP_204_NO_CONTENT)
async def stop_watching(
    issue_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    issue = await _resolve_issue(issue_id, db)
    ws_id = await _get_project_workspace(issue.project_id, db)
    await _require_member(ws_id, current_user.id, db)
    await remove_watcher(db, issue_id, current_user.id)


# ══════════════════════════════════════════════════════════════════════════════
# Issue Templates
# ══════════════════════════════════════════════════════════════════════════════

@router.get("/projects/{project_id}/templates", response_model=list[IssueTemplateOut])
async def list_templates(
    project_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ws_id = await _get_project_workspace(project_id, db)
    await _require_member(ws_id, current_user.id, db)
    templates = await get_templates(db, project_id)
    return [IssueTemplateOut.model_validate(t) for t in templates]


@router.post("/projects/{project_id}/templates", response_model=IssueTemplateOut, status_code=status.HTTP_201_CREATED)
async def create_template_route(
    project_id: UUID,
    body: IssueTemplateCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ws_id = await _get_project_workspace(project_id, db)
    await _require_member(ws_id, current_user.id, db)
    tpl = await create_template(db, project_id, body.model_dump(), current_user.id)
    return IssueTemplateOut.model_validate(tpl)


@router.delete("/projects/{project_id}/templates/{template_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_template_route(
    project_id: UUID,
    template_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ws_id = await _get_project_workspace(project_id, db)
    await _require_member(ws_id, current_user.id, db)
    await delete_template(db, template_id)


# ══════════════════════════════════════════════════════════════════════════════
# Custom Fields
# ══════════════════════════════════════════════════════════════════════════════

@router.get("/workspaces/{workspace_id}/custom-fields", response_model=list[CustomFieldOut])
async def list_custom_fields(
    workspace_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await _require_member(workspace_id, current_user.id, db)
    fields = await get_custom_fields(db, workspace_id)
    return [CustomFieldOut.model_validate(f) for f in fields]


@router.post("/workspaces/{workspace_id}/custom-fields", response_model=CustomFieldOut, status_code=status.HTTP_201_CREATED)
async def create_custom_field_route(
    workspace_id: UUID,
    body: CustomFieldCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await _require_member(workspace_id, current_user.id, db)
    field = await create_custom_field(db, workspace_id, body.model_dump())
    return CustomFieldOut.model_validate(field)


@router.delete("/workspaces/{workspace_id}/custom-fields/{field_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_custom_field_route(
    workspace_id: UUID,
    field_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await _require_member(workspace_id, current_user.id, db)
    await delete_custom_field(db, field_id)


# ══════════════════════════════════════════════════════════════════════════════
# Issue Field Values (Custom field values per issue)
# ══════════════════════════════════════════════════════════════════════════════

@router.get("/issues/{issue_id}/fields", response_model=list[IssueFieldValueOut])
async def get_issue_fields(
    issue_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    issue = await _resolve_issue(issue_id, db)
    ws_id = await _get_project_workspace(issue.project_id, db)
    await _require_member(ws_id, current_user.id, db)
    values = await get_field_values(db, issue_id)
    return [IssueFieldValueOut.model_validate(v) for v in values]


@router.put("/issues/{issue_id}/fields", response_model=IssueFieldValueOut)
async def set_issue_field(
    issue_id: UUID,
    body: IssueFieldValueSet,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    issue = await _resolve_issue(issue_id, db)
    ws_id = await _get_project_workspace(issue.project_id, db)
    await _require_member(ws_id, current_user.id, db)
    fv = await set_field_value(db, issue_id, body.field_id, body.value)
    return IssueFieldValueOut.model_validate(fv)


# ══════════════════════════════════════════════════════════════════════════════
# Bulk Edit
# ══════════════════════════════════════════════════════════════════════════════

@router.post("/issues/bulk-edit", response_model=list[IssueOut])
async def bulk_edit(
    body: BulkEditRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    updates = body.model_dump(exclude={"issue_ids"}, exclude_none=True)
    updated = await bulk_update_issues(db, body.issue_ids, updates)
    return [IssueOut.model_validate(i) for i in updated]
