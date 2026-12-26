"""Add Issue Management features: IssueLink, IssueWatcher, IssueTemplate, CustomField, IssueFieldValue

Revision ID: 005_issue_management
Create Date: 2026-08-09
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "005_issue_management"
down_revision: Union[str, None] = "004_rls"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # ── 1. Issue Links ────────────────────────────────────────────────────────
    op.create_table(
        "issue_links",
        sa.Column("id", sa.UUID(), nullable=False, server_default=sa.text("gen_random_uuid()")),
        sa.Column("source_issue_id", sa.UUID(), sa.ForeignKey("issues.id", ondelete="CASCADE"), nullable=False),
        sa.Column("target_issue_id", sa.UUID(), sa.ForeignKey("issues.id", ondelete="CASCADE"), nullable=False),
        sa.Column("link_type", sa.String(50), nullable=False),  # blocks|blocked_by|duplicates|relates_to|clones
        sa.Column("created_by", sa.UUID(), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.PrimaryKeyConstraint("id"),
        sa.CheckConstraint("source_issue_id != target_issue_id", name="no_self_link"),
    )
    op.create_index("ix_issue_links_source", "issue_links", ["source_issue_id"])
    op.create_index("ix_issue_links_target", "issue_links", ["target_issue_id"])

    # ── 2. Issue Watchers ─────────────────────────────────────────────────────
    op.create_table(
        "issue_watchers",
        sa.Column("issue_id", sa.UUID(), sa.ForeignKey("issues.id", ondelete="CASCADE"), nullable=False),
        sa.Column("user_id", sa.UUID(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.PrimaryKeyConstraint("issue_id", "user_id"),
    )
    op.create_index("ix_issue_watchers_issue", "issue_watchers", ["issue_id"])
    op.create_index("ix_issue_watchers_user",  "issue_watchers", ["user_id"])

    # ── 3. Issue Templates ────────────────────────────────────────────────────
    op.create_table(
        "issue_templates",
        sa.Column("id", sa.UUID(), nullable=False, server_default=sa.text("gen_random_uuid()")),
        sa.Column("project_id", sa.UUID(), sa.ForeignKey("projects.id", ondelete="CASCADE"), nullable=False),
        sa.Column("name", sa.String(100), nullable=False),           # "Bug Report", "Feature Request"
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("issue_type_id", sa.UUID(), sa.ForeignKey("issue_types.id", ondelete="SET NULL"), nullable=True),
        sa.Column("priority_id", sa.UUID(), sa.ForeignKey("priorities.id", ondelete="SET NULL"), nullable=True),
        sa.Column("summary_template", sa.String(500), nullable=True),
        sa.Column("description_template", sa.Text(), nullable=True),
        sa.Column("created_by", sa.UUID(), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_issue_templates_project", "issue_templates", ["project_id"])

    # ── 4. Custom Fields ──────────────────────────────────────────────────────
    op.create_table(
        "custom_fields",
        sa.Column("id", sa.UUID(), nullable=False, server_default=sa.text("gen_random_uuid()")),
        sa.Column("workspace_id", sa.UUID(), sa.ForeignKey("workspaces.id", ondelete="CASCADE"), nullable=False),
        sa.Column("name", sa.String(100), nullable=False),
        sa.Column("field_type", sa.String(30), nullable=False),  # text|number|date|dropdown|checkbox|url
        sa.Column("options", sa.Text(), nullable=True),           # JSON array for dropdown choices
        sa.Column("is_required", sa.Boolean(), default=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_custom_fields_workspace", "custom_fields", ["workspace_id"])

    # ── 5. Issue Field Values ─────────────────────────────────────────────────
    op.create_table(
        "issue_field_values",
        sa.Column("id", sa.UUID(), nullable=False, server_default=sa.text("gen_random_uuid()")),
        sa.Column("issue_id", sa.UUID(), sa.ForeignKey("issues.id", ondelete="CASCADE"), nullable=False),
        sa.Column("field_id", sa.UUID(), sa.ForeignKey("custom_fields.id", ondelete="CASCADE"), nullable=False),
        sa.Column("value_text",   sa.Text(), nullable=True),
        sa.Column("value_number", sa.sa.Numeric(), nullable=True),
        sa.Column("value_date",   sa.DateTime(timezone=True), nullable=True),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), onupdate=sa.func.now()),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("issue_id", "field_id", name="uq_issue_field"),
    )
    op.create_index("ix_issue_field_values_issue", "issue_field_values", ["issue_id"])


def downgrade() -> None:
    op.drop_table("issue_field_values")
    op.drop_table("custom_fields")
    op.drop_table("issue_templates")
    op.drop_table("issue_watchers")
    op.drop_table("issue_links")
