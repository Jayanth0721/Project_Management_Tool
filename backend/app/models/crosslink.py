"""Cross-linking models: Project↔Space and Issue→Page references."""

from uuid import UUID, uuid4
from datetime import datetime
from sqlalchemy import String, DateTime, ForeignKey, func, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class ProjectSpace(Base):
    """Join table linking a Project to one or more Spaces (Bloomcraft↔Bloomcraft Docs)."""
    __tablename__ = "project_spaces"
    __table_args__ = (UniqueConstraint("project_id", "space_id", name="uq_project_space"),)

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    project_id: Mapped[UUID] = mapped_column(
        ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True
    )
    space_id: Mapped[UUID] = mapped_column(
        ForeignKey("spaces.id", ondelete="CASCADE"), nullable=False, index=True
    )
    linked_by: Mapped[UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )


class IssuePageRef(Base):
    """References from an Issue to a Page (Issue→Page cross-link)."""
    __tablename__ = "issue_page_refs"
    __table_args__ = (UniqueConstraint("issue_id", "page_id", name="uq_issue_page_ref"),)

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    issue_id: Mapped[UUID] = mapped_column(
        ForeignKey("issues.id", ondelete="CASCADE"), nullable=False, index=True
    )
    page_id: Mapped[UUID] = mapped_column(
        ForeignKey("pages.id", ondelete="CASCADE"), nullable=False, index=True
    )
    # e.g. "spec", "design", "retro", "reference"
    relationship_type: Mapped[str] = mapped_column(String(50), default="reference")
    created_by: Mapped[UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
