"""Add missing database indexes for query performance

Revision ID: 003_indexes
Create Date: 2026-07-28
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "003_indexes"
down_revision: Union[str, None] = "002_full_schema"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # ── Full-text search indexes (PostgreSQL GIN on tsvector) ──
    op.execute(
        "CREATE INDEX IF NOT EXISTS ix_issues_fts ON issues "
        "USING GIN (to_tsvector('english', coalesce(summary, '') || ' ' || coalesce(description, '')))"
    )
    op.execute(
        "CREATE INDEX IF NOT EXISTS ix_pages_fts ON pages "
        "USING GIN (to_tsvector('english', coalesce(title, '') || ' ' || coalesce(body, '')))"
    )

    # ── Foreign-key indexes ──
    op.create_index(op.f("ix_issue_types_workspace_id"), "issue_types", ["workspace_id"])
    op.create_index(op.f("ix_workflow_statuses_project_id"), "workflow_statuses", ["project_id"])
    op.create_index(op.f("ix_priorities_workspace_id"), "priorities", ["workspace_id"])
    op.create_index(op.f("ix_labels_workspace_id"), "labels", ["workspace_id"])
    op.create_index(op.f("ix_components_project_id"), "components", ["project_id"])
    op.create_index(op.f("ix_versions_project_id"), "versions", ["project_id"])

    # ── Issue query indexes ──
    op.create_index(op.f("ix_issues_status_id"), "issues", ["status_id"])
    op.create_index(op.f("ix_issues_assignee_id"), "issues", ["assignee_id"])
    op.create_index(op.f("ix_issues_sprint_id"), "issues", ["sprint_id"])
    op.create_index(op.f("ix_issues_created_at"), "issues", ["created_at"])

    # ── Page lookup ──
    op.create_index(op.f("ix_pages_slug"), "pages", ["slug"])

    # ── Composite indexes for feed queries ──
    op.create_index(op.f("ix_activities_workspace_created"), "activities", ["workspace_id", sa.text("created_at DESC")])
    op.create_index(op.f("ix_notifications_user_read"), "notifications", ["user_id", "read_at"])

    # ── Composite index for comment lookups ──
    op.create_index(op.f("ix_comments_target"), "comments", ["target_type", "target_id"])


def downgrade() -> None:
    op.execute("DROP INDEX IF EXISTS ix_issues_fts")
    op.execute("DROP INDEX IF EXISTS ix_pages_fts")
    op.drop_index(op.f("ix_comments_target"), table_name="comments")
    op.drop_index(op.f("ix_notifications_user_read"), table_name="notifications")
    op.drop_index(op.f("ix_activities_workspace_created"), table_name="activities")
    op.drop_index(op.f("ix_pages_slug"), table_name="pages")
    op.drop_index(op.f("ix_issues_created_at"), table_name="issues")
    op.drop_index(op.f("ix_issues_sprint_id"), table_name="issues")
    op.drop_index(op.f("ix_issues_assignee_id"), table_name="issues")
    op.drop_index(op.f("ix_issues_status_id"), table_name="issues")
    op.drop_index(op.f("ix_versions_project_id"), table_name="versions")
    op.drop_index(op.f("ix_components_project_id"), table_name="components")
    op.drop_index(op.f("ix_labels_workspace_id"), table_name="labels")
    op.drop_index(op.f("ix_priorities_workspace_id"), table_name="priorities")
    op.drop_index(op.f("ix_workflow_statuses_project_id"), table_name="workflow_statuses")
    op.drop_index(op.f("ix_issue_types_workspace_id"), table_name="issue_types")
