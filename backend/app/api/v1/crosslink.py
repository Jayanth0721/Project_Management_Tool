"""Cross-linking API: Project↔Space links and Issue→Page references."""

from uuid import UUID

from fastapi import APIRouter, Depends, status
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete

from app.db.session import get_db
from app.models.user import User
from app.models.workspace import WorkspaceMember
from app.models.project import Project, Issue
from app.models.space import Space, Page
from app.models.crosslink import ProjectSpace, IssuePageRef
from app.core.security import get_current_user
from app.core.exceptions import NotFoundError, AuthError

router = APIRouter()


# ─────────────────────────────────────────────────────────────────────────────
# Helpers
# ─────────────────────────────────────────────────────────────────────────────

async def _require_member(workspace_id: UUID, user_id: UUID, db: AsyncSession):
    m = await db.get(WorkspaceMember, (workspace_id, user_id))
    if m is None:
        raise AuthError("Not a workspace member", status.HTTP_403_FORBIDDEN)
    return m


async def _require_admin(workspace_id: UUID, user_id: UUID, db: AsyncSession):
    m = await _require_member(workspace_id, user_id, db)
    if m.role not in ("owner", "admin"):
        raise AuthError("Admin access required", status.HTTP_403_FORBIDDEN)
    return m


async def _get_project(project_key: str, db: AsyncSession) -> Project:
    res = await db.execute(select(Project).where(Project.key == project_key))
    p = res.scalar_one_or_none()
    if p is None:
        raise NotFoundError("Project not found")
    return p


# ─────────────────────────────────────────────────────────────────────────────
# Project ↔ Space links
# ─────────────────────────────────────────────────────────────────────────────

@router.get("/projects/{project_key}/linked-spaces")
async def list_linked_spaces(
    project_key: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Return all Spaces linked to a project."""
    project = await _get_project(project_key, db)
    await _require_member(project.workspace_id, current_user.id, db)

    result = await db.execute(
        select(ProjectSpace, Space)
        .join(Space, Space.id == ProjectSpace.space_id)
        .where(ProjectSpace.project_id == project.id)
        .order_by(ProjectSpace.created_at)
    )
    rows = result.all()
    return [
        {
            "link_id": str(ps.id),
            "space_id": str(s.id),
            "space_key": s.key,
            "space_name": s.name,
            "space_icon": s.icon,
            "linked_at": ps.created_at.isoformat() if ps.created_at else None,
        }
        for ps, s in rows
    ]


class LinkSpaceBody(BaseModel):
    space_id: UUID


@router.post("/projects/{project_key}/linked-spaces", status_code=status.HTTP_201_CREATED)
async def link_space_to_project(
    project_key: str,
    body: LinkSpaceBody,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Link a Space to a project."""
    project = await _get_project(project_key, db)
    await _require_admin(project.workspace_id, current_user.id, db)

    space = await db.get(Space, body.space_id)
    if space is None or space.workspace_id != project.workspace_id:
        raise NotFoundError("Space not found in this workspace")

    # Idempotent — upsert via check
    existing = await db.execute(
        select(ProjectSpace).where(
            ProjectSpace.project_id == project.id,
            ProjectSpace.space_id == body.space_id,
        )
    )
    if existing.scalar_one_or_none():
        raise AuthError("Space already linked to this project", status.HTTP_409_CONFLICT)

    link = ProjectSpace(
        project_id=project.id,
        space_id=body.space_id,
        linked_by=current_user.id,
    )
    db.add(link)
    await db.commit()
    return {
        "link_id": str(link.id),
        "space_id": str(space.id),
        "space_key": space.key,
        "space_name": space.name,
        "space_icon": space.icon,
    }


@router.delete("/projects/{project_key}/linked-spaces/{space_id}", status_code=status.HTTP_204_NO_CONTENT)
async def unlink_space_from_project(
    project_key: str,
    space_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    project = await _get_project(project_key, db)
    await _require_admin(project.workspace_id, current_user.id, db)

    await db.execute(
        delete(ProjectSpace).where(
            ProjectSpace.project_id == project.id,
            ProjectSpace.space_id == space_id,
        )
    )
    await db.commit()


# ─────────────────────────────────────────────────────────────────────────────
# Spaces → linked projects (reverse direction)
# ─────────────────────────────────────────────────────────────────────────────

@router.get("/spaces/{space_id}/linked-projects")
async def list_projects_for_space(
    space_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Return all Projects linked to a space."""
    space = await db.get(Space, space_id)
    if space is None:
        raise NotFoundError("Space not found")
    await _require_member(space.workspace_id, current_user.id, db)

    result = await db.execute(
        select(ProjectSpace, Project)
        .join(Project, Project.id == ProjectSpace.project_id)
        .where(ProjectSpace.space_id == space_id)
    )
    rows = result.all()
    return [
        {
            "link_id": str(ps.id),
            "project_id": str(p.id),
            "project_key": p.key,
            "project_name": p.name,
            "linked_at": ps.created_at.isoformat() if ps.created_at else None,
        }
        for ps, p in rows
    ]


# ─────────────────────────────────────────────────────────────────────────────
# Issue → Page references
# ─────────────────────────────────────────────────────────────────────────────

@router.get("/issues/{issue_id}/page-refs")
async def list_issue_page_refs(
    issue_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Return all pages referenced by an issue."""
    issue = await db.get(Issue, issue_id)
    if issue is None:
        raise NotFoundError("Issue not found")

    # Find project → workspace
    project = await db.get(Project, issue.project_id)
    if project is None:
        raise NotFoundError("Project not found")
    await _require_member(project.workspace_id, current_user.id, db)

    result = await db.execute(
        select(IssuePageRef, Page, Space)
        .join(Page, Page.id == IssuePageRef.page_id)
        .join(Space, Space.id == Page.space_id)
        .where(IssuePageRef.issue_id == issue_id)
        .order_by(IssuePageRef.created_at)
    )
    rows = result.all()
    return [
        {
            "ref_id": str(ref.id),
            "page_id": str(page.id),
            "page_title": page.title,
            "page_slug": page.slug,
            "space_id": str(space.id),
            "space_key": space.key,
            "space_name": space.name,
            "relationship_type": ref.relationship_type,
            "created_at": ref.created_at.isoformat() if ref.created_at else None,
        }
        for ref, page, space in rows
    ]


class PageRefBody(BaseModel):
    page_id: UUID
    relationship_type: str = "reference"


@router.post("/issues/{issue_id}/page-refs", status_code=status.HTTP_201_CREATED)
async def add_issue_page_ref(
    issue_id: UUID,
    body: PageRefBody,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    issue = await db.get(Issue, issue_id)
    if issue is None:
        raise NotFoundError("Issue not found")

    project = await db.get(Project, issue.project_id)
    if project is None:
        raise NotFoundError("Project not found")
    await _require_member(project.workspace_id, current_user.id, db)

    page = await db.get(Page, body.page_id)
    if page is None:
        raise NotFoundError("Page not found")

    # Check already exists
    existing = await db.execute(
        select(IssuePageRef).where(
            IssuePageRef.issue_id == issue_id,
            IssuePageRef.page_id == body.page_id,
        )
    )
    if existing.scalar_one_or_none():
        raise AuthError("Page already referenced by this issue", status.HTTP_409_CONFLICT)

    ref = IssuePageRef(
        issue_id=issue_id,
        page_id=body.page_id,
        relationship_type=body.relationship_type,
        created_by=current_user.id,
    )
    db.add(ref)
    await db.commit()

    space = await db.get(Space, page.space_id)
    return {
        "ref_id": str(ref.id),
        "page_id": str(page.id),
        "page_title": page.title,
        "space_key": space.key if space else None,
        "relationship_type": ref.relationship_type,
    }


@router.delete("/issues/{issue_id}/page-refs/{ref_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_issue_page_ref(
    issue_id: UUID,
    ref_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    ref = await db.get(IssuePageRef, ref_id)
    if ref is None or ref.issue_id != issue_id:
        raise NotFoundError("Reference not found")

    issue = await db.get(Issue, issue_id)
    project = await db.get(Project, issue.project_id)
    await _require_member(project.workspace_id, current_user.id, db)

    await db.delete(ref)
    await db.commit()


# ─────────────────────────────────────────────────────────────────────────────
# Traceability: Page → which issues reference it
# ─────────────────────────────────────────────────────────────────────────────

@router.get("/pages/{page_id}/issue-refs")
async def list_page_issue_refs(
    page_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Requirements traceability: return all issues that reference a page."""
    page = await db.get(Page, page_id)
    if page is None:
        raise NotFoundError("Page not found")

    space = await db.get(Space, page.space_id)
    if space is None:
        raise NotFoundError("Space not found")
    await _require_member(space.workspace_id, current_user.id, db)

    result = await db.execute(
        select(IssuePageRef, Issue, Project)
        .join(Issue, Issue.id == IssuePageRef.issue_id)
        .join(Project, Project.id == Issue.project_id)
        .where(IssuePageRef.page_id == page_id)
        .order_by(IssuePageRef.created_at.desc())
    )
    rows = result.all()
    return [
        {
            "ref_id": str(ref.id),
            "issue_id": str(issue.id),
            "issue_key": issue.key,
            "issue_summary": issue.summary,
            "issue_status": str(issue.status_id) if issue.status_id else None,
            "project_key": project.key,
            "project_name": project.name,
            "relationship_type": ref.relationship_type,
            "created_at": ref.created_at.isoformat() if ref.created_at else None,
        }
        for ref, issue, page in rows
    ]
