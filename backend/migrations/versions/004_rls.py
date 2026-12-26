"""Add PostgreSQL Row-Level Security for defense-in-depth workspace isolation

Revision ID: 004_rls
Create Date: 2026-07-28
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "004_rls"
down_revision: Union[str, None] = "003_indexes"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

RLS_TABLES = [
    "workspaces",
    "projects",
    "issue_types",
    "workflow_statuses",
    "priorities",
    "labels",
    "components",
    "versions",
    "issues",
    "boards",
    "sprints",
    "spaces",
    "pages",
    "page_versions",
    "activities",
    "workspace_members",
]

# Tables whose workspace_id is indirect (via parent FK)
INDIRECT_RLS_POLICIES = {
    "issues": """EXISTS (
        SELECT 1 FROM projects WHERE projects.id = issues.project_id
        AND projects.workspace_id = current_setting('app.workspace_id')::uuid
    )""",
    "boards": """EXISTS (
        SELECT 1 FROM projects WHERE projects.id = boards.project_id
        AND projects.workspace_id = current_setting('app.workspace_id')::uuid
    )""",
    "sprints": """EXISTS (
        SELECT 1 FROM projects WHERE projects.id = sprints.project_id
        AND projects.workspace_id = current_setting('app.workspace_id')::uuid
    )""",
    "workflow_statuses": """EXISTS (
        SELECT 1 FROM projects WHERE projects.id = workflow_statuses.project_id
        AND projects.workspace_id = current_setting('app.workspace_id')::uuid
    )""",
    "components": """EXISTS (
        SELECT 1 FROM projects WHERE projects.id = components.project_id
        AND components.workspace_id = current_setting('app.workspace_id')::uuid
    )""",
    "versions": """EXISTS (
        SELECT 1 FROM projects WHERE projects.id = versions.project_id
        AND versions.workspace_id = current_setting('app.workspace_id')::uuid
    )""",
    "pages": """EXISTS (
        SELECT 1 FROM spaces WHERE spaces.id = pages.space_id
        AND spaces.workspace_id = current_setting('app.workspace_id')::uuid
    )""",
    "page_versions": """EXISTS (
        SELECT 1 FROM pages WHERE pages.id = page_versions.page_id
        AND pages.space_id IN (SELECT id FROM spaces WHERE workspace_id = current_setting('app.workspace_id')::uuid)
    )""",
}

DIRECT_RLS_TABLES = [
    "workspaces",
    "projects",
    "issue_types",
    "priorities",
    "labels",
    "spaces",
    "activities",
    "workspace_members",
]


def upgrade() -> None:
    op.execute("CREATE EXTENSION IF NOT EXISTS pgcrypto")

    # Create a function to set the workspace context
    op.execute("""
        CREATE OR REPLACE FUNCTION app.set_workspace_id(ws_id uuid)
        RETURNS void
        LANGUAGE plpgsql
        AS $$
        BEGIN
            PERFORM set_config('app.workspace_id', ws_id::text, true);
        END;
        $$;
    """)

    # Enable RLS and create policies for direct workspace_id tables
    for table in DIRECT_RLS_TABLES:
        op.execute(f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY")
        op.execute(f"""
            CREATE POLICY workspace_isolation ON {table}
            FOR ALL
            USING (workspace_id = current_setting('app.workspace_id')::uuid)
        """)

    # Enable RLS and create policies for indirect tables
    for table, using_clause in INDIRECT_RLS_POLICIES.items():
        op.execute(f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY")
        op.execute(f"""
            CREATE POLICY workspace_isolation ON {table}
            FOR ALL
            USING ({using_clause})
        """)


def downgrade() -> None:
    for table in RLS_TABLES:
        op.execute(f"DROP POLICY IF EXISTS workspace_isolation ON {table}")
        op.execute(f"ALTER TABLE {table} DISABLE ROW LEVEL SECURITY")

    op.execute("DROP FUNCTION IF EXISTS app.set_workspace_id")
