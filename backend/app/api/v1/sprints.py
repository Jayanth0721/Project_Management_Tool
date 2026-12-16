from uuid import UUID

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.db.session import get_db
from app.models.user import User
from app.models.workspace import WorkspaceMember
from app.models.project import Project
from app.models.board import Sprint
from app.schemas.board import SprintCreate, SprintUpdate
from app.core.security import get_current_user
from app.core.exceptions import NotFoundError, AuthError
from app.services.sprint_service import (
    create_sprint,
    get_sprints_for_project,
    get_sprint,
    update_sprint,
    delete_sprint,
    start_sprint,
    complete_sprint,
)

router = APIRouter()


def sprint_to_dict(s: Sprint) -> dict:
    return {
        "id": str(s.id),
        "project_id": str(s.project_id),
        "name": s.name,
        "goal": s.goal,
        "start_date": s.start_date.isoformat() if s.start_date else None,
        "end_date": s.end_date.isoformat() if s.end_date else None,
        "state": s.state,
        "created_at": s.created_at.isoformat() if s.created_at else None,
    }


@router.get("/{project_key}/sprints")
async def list_sprints(
    project_key: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Project).where(Project.key == project_key))
    project = result.scalar_one_or_none()
    if project is None:
        raise NotFoundError("Project not found")
    member = await db.get(WorkspaceMember, (project.workspace_id, current_user.id))
    if member is None:
        raise AuthError("Not a member", status.HTTP_403_FORBIDDEN)
    sprints = await get_sprints_for_project(db, project.id)
    return [sprint_to_dict(s) for s in sprints]


@router.post("/{project_key}/sprints", status_code=status.HTTP_201_CREATED)
async def create_sprint_route(
    project_key: str,
    body: SprintCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Project).where(Project.key == project_key))
    project = result.scalar_one_or_none()
    if project is None:
        raise NotFoundError("Project not found")
    member = await db.get(WorkspaceMember, (project.workspace_id, current_user.id))
    if member is None or member.role not in ("owner", "admin"):
        raise AuthError("Admin access required", status.HTTP_403_FORBIDDEN)
    sprint = await create_sprint(db, project.id, body.name, body.goal, body.start_date, body.end_date)
    return sprint_to_dict(sprint)


@router.get("/{project_key}/sprints/{sprint_id}")
async def get_sprint_route(
    project_key: str,
    sprint_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Project).where(Project.key == project_key))
    project = result.scalar_one_or_none()
    if project is None:
        raise NotFoundError("Project not found")
    member = await db.get(WorkspaceMember, (project.workspace_id, current_user.id))
    if member is None:
        raise AuthError("Not a member", status.HTTP_403_FORBIDDEN)
    sprint = await get_sprint(db, sprint_id)
    if sprint is None or sprint.project_id != project.id:
        raise NotFoundError("Sprint not found")
    return sprint_to_dict(sprint)


@router.patch("/{project_key}/sprints/{sprint_id}")
async def update_sprint_route(
    project_key: str,
    sprint_id: UUID,
    body: SprintUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Project).where(Project.key == project_key))
    project = result.scalar_one_or_none()
    if project is None:
        raise NotFoundError("Project not found")
    member = await db.get(WorkspaceMember, (project.workspace_id, current_user.id))
    if member is None or member.role not in ("owner", "admin"):
        raise AuthError("Admin access required", status.HTTP_403_FORBIDDEN)
    sprint = await get_sprint(db, sprint_id)
    if sprint is None or sprint.project_id != project.id:
        raise NotFoundError("Sprint not found")
    sprint = await update_sprint(db, sprint, body.model_dump(exclude_none=True))
    return sprint_to_dict(sprint)


@router.delete("/{project_key}/sprints/{sprint_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_sprint_route(
    project_key: str,
    sprint_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Project).where(Project.key == project_key))
    project = result.scalar_one_or_none()
    if project is None:
        raise NotFoundError("Project not found")
    member = await db.get(WorkspaceMember, (project.workspace_id, current_user.id))
    if member is None or member.role not in ("owner", "admin"):
        raise AuthError("Admin access required", status.HTTP_403_FORBIDDEN)
    sprint = await get_sprint(db, sprint_id)
    if sprint is None or sprint.project_id != project.id:
        raise NotFoundError("Sprint not found")
    await delete_sprint(db, sprint)


@router.post("/{project_key}/sprints/{sprint_id}/start")
async def start_sprint_route(
    project_key: str,
    sprint_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Project).where(Project.key == project_key))
    project = result.scalar_one_or_none()
    if project is None:
        raise NotFoundError("Project not found")
    member = await db.get(WorkspaceMember, (project.workspace_id, current_user.id))
    if member is None or member.role not in ("owner", "admin"):
        raise AuthError("Admin access required", status.HTTP_403_FORBIDDEN)
    sprint = await get_sprint(db, sprint_id)
    if sprint is None or sprint.project_id != project.id:
        raise NotFoundError("Sprint not found")
    sprint = await start_sprint(db, sprint)
    return sprint_to_dict(sprint)


@router.post("/{project_key}/sprints/{sprint_id}/complete")
async def complete_sprint_route(
    project_key: str,
    sprint_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Project).where(Project.key == project_key))
    project = result.scalar_one_or_none()
    if project is None:
        raise NotFoundError("Project not found")
    member = await db.get(WorkspaceMember, (project.workspace_id, current_user.id))
    if member is None or member.role not in ("owner", "admin"):
        raise AuthError("Admin access required", status.HTTP_403_FORBIDDEN)
    sprint = await get_sprint(db, sprint_id)
    if sprint is None or sprint.project_id != project.id:
        raise NotFoundError("Sprint not found")
    sprint = await complete_sprint(db, sprint)
    return sprint_to_dict(sprint)


# ── Sprint Goal (inline edit) ─────────────────────────────────────────────────

from pydantic import BaseModel as _BM


class SprintGoalBody(_BM):
    goal: str | None = None


@router.patch("/{project_key}/sprints/{sprint_id}/goal")
async def set_sprint_goal(
    project_key: str,
    sprint_id: UUID,
    body: SprintGoalBody,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Project).where(Project.key == project_key))
    project = result.scalar_one_or_none()
    if project is None:
        raise NotFoundError("Project not found")
    member = await db.get(WorkspaceMember, (project.workspace_id, current_user.id))
    if member is None:
        raise AuthError("Not a member", status.HTTP_403_FORBIDDEN)
    sprint = await get_sprint(db, sprint_id)
    if sprint is None or sprint.project_id != project.id:
        raise NotFoundError("Sprint not found")
    sprint.goal = body.goal
    await db.commit()
    await db.refresh(sprint)
    return sprint_to_dict(sprint)


# ── Epics Roadmap ─────────────────────────────────────────────────────────────

from sqlalchemy import select as _sel
from app.models.project import Issue as _Issue, IssueType as _IssueType  # noqa


@router.get("/{project_key}/epics-roadmap")
async def epics_roadmap(
    project_key: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Return all epics for the project with sprint + child issue info for the roadmap view."""
    result = await db.execute(select(Project).where(Project.key == project_key))
    project = result.scalar_one_or_none()
    if project is None:
        raise NotFoundError("Project not found")
    member = await db.get(WorkspaceMember, (project.workspace_id, current_user.id))
    if member is None:
        raise AuthError("Not a member", status.HTTP_403_FORBIDDEN)

    # Resolve the "Epic" issue type id for this project (by name, case-insensitive)
    it_result = await db.execute(
        _sel(_IssueType).where(_IssueType.project_id == project.id)
    )
    issue_types = it_result.scalars().all()
    epic_type_ids = {str(t.id) for t in issue_types if t.name.lower() == "epic"}

    # All issues
    all_issues_r = await db.execute(
        _sel(_Issue).where(_Issue.project_id == project.id)
    )
    all_issues = all_issues_r.scalars().all()

    # Build child count map (parent_issue_id → count)
    child_counts: dict[str, int] = {}
    for i in all_issues:
        if i.parent_issue_id:
            k = str(i.parent_issue_id)
            child_counts[k] = child_counts.get(k, 0) + 1

    # All sprints for date ranges
    sprints_r = await db.execute(
        _sel(Sprint).where(Sprint.project_id == project.id)
    )
    sprints = {str(s.id): s for s in sprints_r.scalars().all()}

    roadmap = []
    for issue in all_issues:
        # Include if it's an epic type OR has children (implicit epic)
        is_epic = str(issue.issue_type_id) in epic_type_ids if issue.issue_type_id else False
        has_children = str(issue.id) in child_counts

        if not (is_epic or has_children):
            continue

        sprint = sprints.get(str(issue.sprint_id)) if issue.sprint_id else None
        roadmap.append({
            "id": str(issue.id),
            "key": issue.key,
            "summary": issue.summary,
            "issue_type_id": str(issue.issue_type_id) if issue.issue_type_id else None,
            "status_id": str(issue.status_id) if issue.status_id else None,
            "priority_id": str(issue.priority_id) if issue.priority_id else None,
            "assignee_id": str(issue.assignee_id) if issue.assignee_id else None,
            "sprint_id": str(issue.sprint_id) if issue.sprint_id else None,
            "sprint_name": sprint.name if sprint else None,
            "sprint_start": sprint.start_date.isoformat() if sprint and sprint.start_date else None,
            "sprint_end": sprint.end_date.isoformat() if sprint and sprint.end_date else None,
            "sprint_state": sprint.state if sprint else None,
            "child_count": child_counts.get(str(issue.id), 0),
            "due_date": issue.due_date.isoformat() if issue.due_date else None,
            "story_points": issue.story_points,
            "created_at": issue.created_at.isoformat() if issue.created_at else None,
        })

    return {
        "epics": roadmap,
        "sprints": [
            {
                "id": str(s.id),
                "name": s.name,
                "goal": s.goal,
                "state": s.state,
                "start_date": s.start_date.isoformat() if s.start_date else None,
                "end_date": s.end_date.isoformat() if s.end_date else None,
            }
            for s in sprints.values()
        ],
    }