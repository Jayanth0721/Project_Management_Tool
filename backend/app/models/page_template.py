"""Page templates — built-in and custom templates for Bloomcraft-style pages."""

from uuid import UUID, uuid4
from datetime import datetime
from sqlalchemy import String, Text, Boolean, DateTime, ForeignKey, func
from sqlalchemy.orm import Mapped, mapped_column
from app.db.base import Base


class PageTemplate(Base):
    """
    A page template — either system-built-in (workspace_id=null, is_builtin=true)
    or custom per-workspace.
    """

    __tablename__ = "page_templates"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    workspace_id: Mapped[UUID | None] = mapped_column(
        ForeignKey("workspaces.id", ondelete="CASCADE"), nullable=True, index=True
    )
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    icon: Mapped[str] = mapped_column(String(10), default="📄")
    category: Mapped[str] = mapped_column(String(80), default="General")
    body: Mapped[str | None] = mapped_column(Text, nullable=True)  # HTML body
    is_builtin: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
