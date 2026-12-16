"""Automation rule engine — evaluates and executes rules on trigger events."""

import json
import logging
from uuid import UUID
from datetime import datetime, timezone, timedelta

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.automation import AutomationRule, AutomationExecution
from app.models.project import Issue, WorkflowStatus, IssueType
from app.models.activity import Notification

log = logging.getLogger(__name__)


# ─────────────────────────────────────────────────────────────────────────────
# CRUD helpers
# ─────────────────────────────────────────────────────────────────────────────

async def get_rules_for_project(db: AsyncSession, project_id: UUID) -> list[AutomationRule]:
    result = await db.execute(
        select(AutomationRule)
        .where(AutomationRule.project_id == project_id)
        .order_by(AutomationRule.created_at)
    )
    return list(result.scalars().all())


async def get_rule(db: AsyncSession, rule_id: UUID) -> AutomationRule | None:
    return await db.get(AutomationRule, rule_id)


async def create_rule(db: AsyncSession, project_id: UUID, data: dict, created_by: UUID) -> AutomationRule:
    rule = AutomationRule(
        project_id=project_id,
        name=data["name"],
        description=data.get("description"),
        trigger=data["trigger"],
        trigger_config=json.dumps(data.get("trigger_config", {})),
        action=data["action"],
        action_config=json.dumps(data.get("action_config", {})),
        is_enabled=data.get("is_enabled", True),
        created_by=created_by,
    )
    db.add(rule)
    await db.commit()
    await db.refresh(rule)
    return rule


async def update_rule(db: AsyncSession, rule: AutomationRule, data: dict) -> AutomationRule:
    for field in ("name", "description", "is_enabled"):
        if field in data:
            setattr(rule, field, data[field])
    if "trigger_config" in data:
        rule.trigger_config = json.dumps(data["trigger_config"])
    if "action_config" in data:
        rule.action_config = json.dumps(data["action_config"])
    await db.commit()
    await db.refresh(rule)
    return rule


async def delete_rule(db: AsyncSession, rule: AutomationRule) -> None:
    await db.delete(rule)
    await db.commit()


async def get_executions(
    db: AsyncSession, rule_id: UUID, limit: int = 20
) -> list[AutomationExecution]:
    result = await db.execute(
        select(AutomationExecution)
        .where(AutomationExecution.rule_id == rule_id)
        .order_by(AutomationExecution.executed_at.desc())
        .limit(limit)
    )
    return list(result.scalars().all())


# ─────────────────────────────────────────────────────────────────────────────
# Execution log helper
# ─────────────────────────────────────────────────────────────────────────────

async def _log_execution(
    db: AsyncSession,
    rule_id: UUID,
    issue_id: UUID | None,
    status: str,
    detail: str | None = None,
) -> None:
    ex = AutomationExecution(rule_id=rule_id, issue_id=issue_id, status=status, detail=detail)
    db.add(ex)
    # Don't commit here — caller handles transaction


# ─────────────────────────────────────────────────────────────────────────────
# Action executors
# ─────────────────────────────────────────────────────────────────────────────

async def _action_auto_assign(db: AsyncSession, issue: Issue, config: dict) -> str:
    assignee_id_str = config.get("assignee_id")
    if not assignee_id_str:
        return "skipped: no assignee_id in config"
    issue.assignee_id = UUID(assignee_id_str)
    return f"assigned to {assignee_id_str}"


async def _action_close_parent(db: AsyncSession, issue: Issue, config: dict) -> str:
    if not issue.parent_issue_id:
        return "skipped: issue has no parent"

    parent = await db.get(Issue, issue.parent_issue_id)
    if not parent:
        return "skipped: parent not found"

    # Check all siblings are done
    siblings_result = await db.execute(
        select(Issue).where(
            Issue.parent_issue_id == issue.parent_issue_id,
            Issue.id != issue.id,
        )
    )
    siblings = siblings_result.scalars().all()

    # Load statuses for this project
    statuses_result = await db.execute(
        select(WorkflowStatus).where(WorkflowStatus.project_id == parent.project_id)
    )
    statuses = {str(s.id): s for s in statuses_result.scalars().all()}

    # Check if all siblings are in a "done" category status
    for sib in siblings:
        sib_status = statuses.get(str(sib.status_id))
        if not sib_status or sib_status.category not in ("done", "closed"):
            return "skipped: not all sibling tasks are done"

    # Find the target "done" status for parent's project
    done_status_name = config.get("done_status_name", "Closed")
    done_status = next(
        (s for s in statuses.values() if s.name.lower() == done_status_name.lower()),
        None,
    )
    if not done_status:
        done_status = next((s for s in statuses.values() if s.category in ("done", "closed")), None)
    if not done_status:
        return "skipped: no done status found"

    parent.status_id = done_status.id
    return f"closed parent {parent.key} → {done_status.name}"


async def _action_notify_assignee(db: AsyncSession, issue: Issue, config: dict) -> str:
    if not issue.assignee_id:
        return "skipped: issue has no assignee"

    message = config.get("message", f"Automation: issue {issue.key} needs your attention")
    notif = Notification(
        user_id=issue.assignee_id,
        kind="automation",
        payload_json=json.dumps({
            "issue_id": str(issue.id),
            "issue_key": issue.key,
            "message": message,
        }),
    )
    db.add(notif)
    return f"notified assignee {issue.assignee_id}"


async def _action_transition_status(db: AsyncSession, issue: Issue, config: dict) -> str:
    target_name = config.get("status_name")
    if not target_name:
        return "skipped: no status_name in config"

    statuses_result = await db.execute(
        select(WorkflowStatus).where(WorkflowStatus.project_id == issue.project_id)
    )
    target = next(
        (s for s in statuses_result.scalars().all() if s.name.lower() == target_name.lower()),
        None,
    )
    if not target:
        return f"skipped: status '{target_name}' not found"

    issue.status_id = target.id
    return f"transitioned to {target.name}"


# ─────────────────────────────────────────────────────────────────────────────
# Trigger: issue_created
# ─────────────────────────────────────────────────────────────────────────────

async def fire_issue_created(db: AsyncSession, issue: Issue) -> None:
    """Call this right after an issue is created."""
    rules_result = await db.execute(
        select(AutomationRule).where(
            AutomationRule.project_id == issue.project_id,
            AutomationRule.trigger == "issue_created",
            AutomationRule.is_enabled == True,  # noqa: E712
        )
    )
    rules = rules_result.scalars().all()

    for rule in rules:
        tc = rule.get_trigger_config()
        ac = rule.get_action_config()

        # Optional: filter by issue type name
        if "issue_type_name" in tc and tc["issue_type_name"] and issue.issue_type_id:
            it = await db.get(IssueType, issue.issue_type_id)
            if not it or it.name.lower() != tc["issue_type_name"].lower():
                await _log_execution(db, rule.id, issue.id, "skipped", "issue type mismatch")
                continue

        try:
            detail = await _dispatch_action(db, rule.action, issue, ac)
            status = "success"
        except Exception as exc:
            detail = str(exc)
            status = "failed"
            log.exception("Automation rule %s failed", rule.id)

        await _log_execution(db, rule.id, issue.id, status, detail)

    await db.commit()


# ─────────────────────────────────────────────────────────────────────────────
# Trigger: subtasks_completed (call when any issue status changes)
# ─────────────────────────────────────────────────────────────────────────────

async def fire_issue_status_changed(db: AsyncSession, issue: Issue) -> None:
    """Call this after an issue's status is updated."""
    rules_result = await db.execute(
        select(AutomationRule).where(
            AutomationRule.project_id == issue.project_id,
            AutomationRule.trigger == "subtasks_completed",
            AutomationRule.is_enabled == True,  # noqa: E712
        )
    )
    rules = rules_result.scalars().all()

    for rule in rules:
        ac = rule.get_action_config()
        try:
            detail = await _dispatch_action(db, rule.action, issue, ac)
            status = "success"
        except Exception as exc:
            detail = str(exc)
            status = "failed"
            log.exception("Automation rule %s failed", rule.id)

        await _log_execution(db, rule.id, issue.id, status, detail)

    await db.commit()


# ─────────────────────────────────────────────────────────────────────────────
# Trigger: due_date_approaching (called by background scheduler)
# ─────────────────────────────────────────────────────────────────────────────

async def fire_due_date_approaching(db: AsyncSession) -> None:
    """Scan all issues and fire rules for upcoming due dates."""
    rules_result = await db.execute(
        select(AutomationRule).where(
            AutomationRule.trigger == "due_date_approaching",
            AutomationRule.is_enabled == True,  # noqa: E712
        )
    )
    rules = rules_result.scalars().all()

    for rule in rules:
        tc = rule.get_trigger_config()
        ac = rule.get_action_config()
        days = int(tc.get("days_before", 2))
        target_date = datetime.now(timezone.utc).date() + timedelta(days=days)

        # Find issues in this project with due_date == target_date, not yet done
        issues_result = await db.execute(
            select(Issue).where(
                Issue.project_id == rule.project_id,
                Issue.due_date != None,  # noqa: E711
                Issue.resolution == None,  # noqa: E711
            )
        )
        issues = issues_result.scalars().all()

        for issue in issues:
            if not issue.due_date:
                continue
            due = issue.due_date.date() if hasattr(issue.due_date, "date") else issue.due_date
            if due != target_date:
                continue

            # Avoid duplicate notifications — check recent executions
            recent_result = await db.execute(
                select(AutomationExecution).where(
                    AutomationExecution.rule_id == rule.id,
                    AutomationExecution.issue_id == issue.id,
                ).order_by(AutomationExecution.executed_at.desc()).limit(1)
            )
            recent = recent_result.scalar_one_or_none()
            if recent and (datetime.now(timezone.utc) - recent.executed_at).days < 1:
                continue  # Already fired today

            try:
                detail = await _dispatch_action(db, rule.action, issue, ac)
                status = "success"
            except Exception as exc:
                detail = str(exc)
                status = "failed"

            await _log_execution(db, rule.id, issue.id, status, detail)

    await db.commit()


# ─────────────────────────────────────────────────────────────────────────────
# Action dispatcher
# ─────────────────────────────────────────────────────────────────────────────

async def _dispatch_action(db: AsyncSession, action: str, issue: Issue, config: dict) -> str:
    if action == "auto_assign":
        return await _action_auto_assign(db, issue, config)
    elif action == "close_parent":
        return await _action_close_parent(db, issue, config)
    elif action == "notify_assignee":
        return await _action_notify_assignee(db, issue, config)
    elif action == "transition_status":
        return await _action_transition_status(db, issue, config)
    else:
        return f"unknown action: {action}"
