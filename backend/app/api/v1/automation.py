"""Automation Rules REST API — CRUD + run history per project."""

from uuid import UUID

from fastapi import APIRouter, Depends, status
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import Literal

from app.db.session import get_db
from app.models.user import User
from app.models.workspace import WorkspaceMember
from app.models.project import Project
from app.models.automation import AutomationRule, AutomationExecution
from app.core.security import get_current_user
from app.core.exceptions import NotFoundError, AuthError
from app.services.automation_service import (
    get_rules_for_project,
    get_rule,
    create_rule,
    update_rule,
    delete_rule,
    get_executions,
)

router = APIRouter()

# ─────────────────────────────────────────────────────────────────────────────
# Schemas
# ─────────────────────────────────────────────────────────────────────────────

class RuleCreate(BaseModel):
    name: str
    description: str | None = None
    trigger: Literal["issue_created", "subtasks_completed", "due_date_approaching"]
    trigger_config: dict = {}
    action: Literal["auto_assign", "close_parent", "notify_assignee", "transition_status"]
    action_config: dict = {}
    is_enabled: bool = True


class RuleUpdate(BaseModel):
    name: str | None = None
    description: str | None = None
    is_enabled: bool | None = None
    trigger_config: dict | None = None
    action_config: dict | None = None


# ─────────────────────────────────────────────────────────────────────────────
# Serialisers
# ─────────────────────────────────────────────────────────────────────────────

def _rule_to_dict(r: AutomationRule) -> dict:
    return {
        "id": str(r.id),
        "project_id": str(r.project_id),
        "name": r.name,
        "description": r.description,
        "trigger": r.trigger,
        "trigger_config": r.get_trigger_config(),
        "action": r.action,
        "action_config": r.get_action_config(),
        "is_enabled": r.is_enabled,
        "created_by": str(r.created_by) if r.created_by else None,
        "created_at": r.created_at.isoformat() if r.created_at else None,
        "updated_at": r.updated_at.isoformat() if r.updated_at else None,
    }


def _exec_to_dict(e: AutomationExecution) -> dict:
    return {
        "id": str(e.id),
        "rule_id": str(e.rule_id),
        "issue_id": str(e.issue_id) if e.issue_id else None,
        "status": e.status,
        "detail": e.detail,
        "executed_at": e.executed_at.isoformat() if e.executed_at else None,
    }


# ─────────────────────────────────────────────────────────────────────────────
# Auth helpers
# ─────────────────────────────────────────────────────────────────────────────

async def _get_project(key: str, db: AsyncSession) -> Project:
    result = await db.execute(select(Project).where(Project.key == key))
    proj = result.scalar_one_or_none()
    if proj is None:
        raise NotFoundError("Project not found")
    return proj


async def _require_member(proj: Project, user_id: UUID, db: AsyncSession):
    m = await db.get(WorkspaceMember, (proj.workspace_id, user_id))
    if m is None:
        raise AuthError("Not a workspace member", status.HTTP_403_FORBIDDEN)
    return m


async def _require_admin(proj: Project, user_id: UUID, db: AsyncSession):
    m = await _require_member(proj, user_id, db)
    if m.role not in ("owner", "admin"):
        raise AuthError("Admin access required", status.HTTP_403_FORBIDDEN)


# ─────────────────────────────────────────────────────────────────────────────
# Routes
# ─────────────────────────────────────────────────────────────────────────────

@router.get("/projects/{project_key}/automation/rules")
async def list_rules(
    project_key: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    proj = await _get_project(project_key, db)
    await _require_member(proj, current_user.id, db)
    rules = await get_rules_for_project(db, proj.id)
    return [_rule_to_dict(r) for r in rules]


@router.post("/projects/{project_key}/automation/rules", status_code=status.HTTP_201_CREATED)
async def create_rule_route(
    project_key: str,
    body: RuleCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    proj = await _get_project(project_key, db)
    await _require_admin(proj, current_user.id, db)
    rule = await create_rule(db, proj.id, body.model_dump(), current_user.id)
    return _rule_to_dict(rule)


@router.get("/projects/{project_key}/automation/rules/{rule_id}")
async def get_rule_route(
    project_key: str,
    rule_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    proj = await _get_project(project_key, db)
    await _require_member(proj, current_user.id, db)
    rule = await get_rule(db, rule_id)
    if rule is None or rule.project_id != proj.id:
        raise NotFoundError("Rule not found")
    return _rule_to_dict(rule)


@router.patch("/projects/{project_key}/automation/rules/{rule_id}")
async def update_rule_route(
    project_key: str,
    rule_id: UUID,
    body: RuleUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    proj = await _get_project(project_key, db)
    await _require_admin(proj, current_user.id, db)
    rule = await get_rule(db, rule_id)
    if rule is None or rule.project_id != proj.id:
        raise NotFoundError("Rule not found")
    rule = await update_rule(db, rule, body.model_dump(exclude_none=True))
    return _rule_to_dict(rule)


@router.delete("/projects/{project_key}/automation/rules/{rule_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_rule_route(
    project_key: str,
    rule_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    proj = await _get_project(project_key, db)
    await _require_admin(proj, current_user.id, db)
    rule = await get_rule(db, rule_id)
    if rule is None or rule.project_id != proj.id:
        raise NotFoundError("Rule not found")
    await delete_rule(db, rule)


@router.get("/projects/{project_key}/automation/rules/{rule_id}/executions")
async def list_executions(
    project_key: str,
    rule_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    proj = await _get_project(project_key, db)
    await _require_member(proj, current_user.id, db)
    rule = await get_rule(db, rule_id)
    if rule is None or rule.project_id != proj.id:
        raise NotFoundError("Rule not found")
    execs = await get_executions(db, rule_id)
    return [_exec_to_dict(e) for e in execs]


# ── Trigger constants (for frontend dropdowns) ────────────────────────────────

@router.get("/automation/triggers")
async def list_trigger_options(_: User = Depends(get_current_user)):
    return [
        {
            "value": "issue_created",
            "label": "Issue Created",
            "description": "Fires whenever a new issue is created in this project",
            "config_schema": {
                "issue_type_name": {"type": "string", "label": "Issue type filter (optional)", "placeholder": "Bug, Epic, Story…"},
            },
        },
        {
            "value": "subtasks_completed",
            "label": "All Sub-tasks Completed",
            "description": "Fires when every child issue of a parent reaches a Done/Closed status",
            "config_schema": {},
        },
        {
            "value": "due_date_approaching",
            "label": "Due Date Approaching",
            "description": "Fires N days before an issue's due date (checked daily)",
            "config_schema": {
                "days_before": {"type": "number", "label": "Days before due date", "default": 2},
            },
        },
    ]


@router.get("/automation/actions")
async def list_action_options(_: User = Depends(get_current_user)):
    return [
        {
            "value": "auto_assign",
            "label": "Auto-assign to Member",
            "description": "Automatically sets the assignee when the rule fires",
            "config_schema": {
                "assignee_id": {"type": "user", "label": "Assign to"},
            },
        },
        {
            "value": "close_parent",
            "label": "Close Parent Issue",
            "description": "Transitions the parent issue to Done/Closed when all sub-tasks are finished",
            "config_schema": {
                "done_status_name": {"type": "string", "label": "Done status name", "default": "Closed"},
            },
        },
        {
            "value": "notify_assignee",
            "label": "Notify Assignee",
            "description": "Sends an in-app notification to the current assignee",
            "config_schema": {
                "message": {"type": "string", "label": "Notification message", "default": "Your issue needs attention"},
            },
        },
        {
            "value": "transition_status",
            "label": "Transition Status",
            "description": "Moves the issue to the specified workflow status",
            "config_schema": {
                "status_name": {"type": "string", "label": "Target status name", "placeholder": "In Review, Resolved…"},
            },
        },
    ]
