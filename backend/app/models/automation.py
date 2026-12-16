"""Automation Rule models — AutomationRule and AutomationExecution"""

from uuid import UUID, uuid4
from datetime import datetime
import json

from sqlalchemy import String, Text, Boolean, DateTime, ForeignKey, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class AutomationRule(Base):
    """
    A project-scoped automation rule.

    trigger (str) — what fires this rule:
        "issue_created"        — any new issue in the project
        "subtasks_completed"   — all sub-tasks of an issue are done
        "due_date_approaching" — issue due_date is within N days

    trigger_config (JSON) — extra filter / params:
        issue_created:        { "issue_type_name": "Bug" }   # optional type filter
        subtasks_completed:   {}
        due_date_approaching: { "days_before": 2 }

    action (str) — what to do:
        "auto_assign"         — set assignee_id
        "close_parent"        — transition parent issue to a "done" status
        "notify_assignee"     — create notification for the assignee
        "transition_status"   — move issue to a specific status

    action_config (JSON):
        auto_assign:         { "assignee_id": "<uuid>" }
        close_parent:        { "done_status_name": "Closed" }
        notify_assignee:     { "message": "Your issue is due soon" }
        transition_status:   { "status_name": "In Review" }
    """

    __tablename__ = "automation_rules"

    TRIGGERS = ("issue_created", "subtasks_completed", "due_date_approaching")
    ACTIONS = ("auto_assign", "close_parent", "notify_assignee", "transition_status")

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    project_id: Mapped[UUID] = mapped_column(
        ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    trigger: Mapped[str] = mapped_column(String(50), nullable=False)
    trigger_config: Mapped[str] = mapped_column(Text, default="{}")
    action: Mapped[str] = mapped_column(String(50), nullable=False)
    action_config: Mapped[str] = mapped_column(Text, default="{}")
    is_enabled: Mapped[bool] = mapped_column(Boolean, default=True)
    created_by: Mapped[UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    def get_trigger_config(self) -> dict:
        try:
            return json.loads(self.trigger_config or "{}")
        except Exception:
            return {}

    def get_action_config(self) -> dict:
        try:
            return json.loads(self.action_config or "{}")
        except Exception:
            return {}


class AutomationExecution(Base):
    """Audit log of every time a rule was triggered."""

    __tablename__ = "automation_executions"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    rule_id: Mapped[UUID] = mapped_column(
        ForeignKey("automation_rules.id", ondelete="CASCADE"), nullable=False, index=True
    )
    issue_id: Mapped[UUID | None] = mapped_column(
        ForeignKey("issues.id", ondelete="SET NULL"), nullable=True
    )
    status: Mapped[str] = mapped_column(String(20), default="success")  # success|failed|skipped
    detail: Mapped[str | None] = mapped_column(Text, nullable=True)
    executed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
