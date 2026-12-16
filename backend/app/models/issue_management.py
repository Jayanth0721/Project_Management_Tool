"""Issue Management models: IssueLink, IssueWatcher, IssueTemplate, CustomField, IssueFieldValue"""

from uuid import UUID, uuid4
from datetime import datetime
import json
from sqlalchemy import (
    String, Text, Boolean, DateTime, ForeignKey, CheckConstraint,
    UniqueConstraint, Numeric, func,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class IssueLink(Base):
    """Directional link between two issues (blocks, duplicates, etc.)"""
    __tablename__ = "issue_links"

    LINK_TYPES = ("blocks", "blocked_by", "duplicates", "is_duplicated_by", "relates_to", "clones")

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    source_issue_id: Mapped[UUID] = mapped_column(
        ForeignKey("issues.id", ondelete="CASCADE"), nullable=False, index=True
    )
    target_issue_id: Mapped[UUID] = mapped_column(
        ForeignKey("issues.id", ondelete="CASCADE"), nullable=False, index=True
    )
    link_type: Mapped[str] = mapped_column(String(50), nullable=False)
    created_by: Mapped[UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    __table_args__ = (
        CheckConstraint("source_issue_id != target_issue_id", name="no_self_link"),
    )


class IssueWatcher(Base):
    """User subscribed to an issue (without being assigned)"""
    __tablename__ = "issue_watchers"

    issue_id: Mapped[UUID] = mapped_column(
        ForeignKey("issues.id", ondelete="CASCADE"), nullable=False, primary_key=True
    )
    user_id: Mapped[UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, primary_key=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )


class IssueTemplate(Base):
    """Pre-defined issue creation template (Bug Report, Feature Request, etc.)"""
    __tablename__ = "issue_templates"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    project_id: Mapped[UUID] = mapped_column(
        ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    issue_type_id: Mapped[UUID | None] = mapped_column(
        ForeignKey("issue_types.id", ondelete="SET NULL"), nullable=True
    )
    priority_id: Mapped[UUID | None] = mapped_column(
        ForeignKey("priorities.id", ondelete="SET NULL"), nullable=True
    )
    summary_template: Mapped[str | None] = mapped_column(String(500), nullable=True)
    description_template: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_by: Mapped[UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )


class CustomField(Base):
    """Workspace-level custom field definition (text, number, date, dropdown, etc.)"""
    __tablename__ = "custom_fields"

    FIELD_TYPES = ("text", "number", "date", "dropdown", "checkbox", "url")

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    workspace_id: Mapped[UUID] = mapped_column(
        ForeignKey("workspaces.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    field_type: Mapped[str] = mapped_column(String(30), nullable=False)
    # JSON string: ["Option A", "Option B"] for dropdown type
    options: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_required: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    def get_options(self) -> list[str]:
        if self.options:
            try:
                return json.loads(self.options)
            except Exception:
                return []
        return []

    def set_options(self, opts: list[str]) -> None:
        self.options = json.dumps(opts)


class IssueFieldValue(Base):
    """Stores the value of a custom field for a specific issue"""
    __tablename__ = "issue_field_values"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    issue_id: Mapped[UUID] = mapped_column(
        ForeignKey("issues.id", ondelete="CASCADE"), nullable=False, index=True
    )
    field_id: Mapped[UUID] = mapped_column(
        ForeignKey("custom_fields.id", ondelete="CASCADE"), nullable=False
    )
    value_text: Mapped[str | None] = mapped_column(Text, nullable=True)
    value_number: Mapped[float | None] = mapped_column(Numeric, nullable=True)
    value_date: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    __table_args__ = (
        UniqueConstraint("issue_id", "field_id", name="uq_issue_field"),
    )
