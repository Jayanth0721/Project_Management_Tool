"""Template API + version restore + mention support for pages."""

from uuid import UUID

from fastapi import APIRouter, Depends, status
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.db.session import get_db
from app.models.user import User
from app.models.workspace import Workspace, WorkspaceMember
from app.models.space import Space, Page, PageVersion
from app.core.security import get_current_user
from app.core.exceptions import NotFoundError, AuthError
from app.services.page_template_service import (
    list_templates,
    get_template,
    create_custom_template,
    delete_template,
    parse_and_notify_mentions,
)

router = APIRouter()


# ─────────────────────────────────────────────────────────────────────────────
# Helpers
# ─────────────────────────────────────────────────────────────────────────────

async def _require_workspace_member(workspace_id: UUID, user_id: UUID, db: AsyncSession):
    m = await db.get(WorkspaceMember, (workspace_id, user_id))
    if m is None:
        raise AuthError("Not a workspace member", status.HTTP_403_FORBIDDEN)
    return m


async def _require_workspace_admin(workspace_id: UUID, user_id: UUID, db: AsyncSession):
    m = await _require_workspace_member(workspace_id, user_id, db)
    if m.role not in ("owner", "admin"):
        raise AuthError("Admin access required", status.HTTP_403_FORBIDDEN)
    return m


def _tpl_to_dict(t) -> dict:
    return {
        "id": str(t.id),
        "name": t.name,
        "description": t.description,
        "icon": t.icon,
        "category": t.category,
        "body": t.body,
        "is_builtin": t.is_builtin,
        "workspace_id": str(t.workspace_id) if t.workspace_id else None,
    }


# ─────────────────────────────────────────────────────────────────────────────
# Templates — workspace-scoped
# ─────────────────────────────────────────────────────────────────────────────

class TemplateCreate(BaseModel):
    name: str
    description: str | None = None
    icon: str = "📄"
    category: str = "Custom"
    body: str = ""


@router.get("/workspaces/{workspace_id}/page-templates")
async def list_page_templates(
    workspace_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await _require_workspace_member(workspace_id, current_user.id, db)
    templates = await list_templates(db, workspace_id)
    return [_tpl_to_dict(t) for t in templates]


@router.post("/workspaces/{workspace_id}/page-templates", status_code=status.HTTP_201_CREATED)
async def create_template(
    workspace_id: UUID,
    body: TemplateCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await _require_workspace_admin(workspace_id, current_user.id, db)
    tpl = await create_custom_template(db, workspace_id, body.model_dump())
    return _tpl_to_dict(tpl)


@router.delete("/workspaces/{workspace_id}/page-templates/{template_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_template_route(
    workspace_id: UUID,
    template_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await _require_workspace_admin(workspace_id, current_user.id, db)
    tpl = await get_template(db, template_id)
    if tpl is None or tpl.workspace_id != workspace_id:
        raise NotFoundError("Template not found")
    if tpl.is_builtin:
        raise AuthError("Cannot delete built-in templates", status.HTTP_400_BAD_REQUEST)
    await delete_template(db, tpl)


# ─────────────────────────────────────────────────────────────────────────────
# Version restore
# ─────────────────────────────────────────────────────────────────────────────

@router.post("/spaces/{space_id}/pages/{page_id}/versions/{version_number}/restore")
async def restore_page_version(
    space_id: UUID,
    page_id: UUID,
    version_number: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Restore a page to a previous version body."""
    space = await db.get(Space, space_id)
    if space is None:
        raise NotFoundError("Space not found")
    await _require_workspace_admin(space.workspace_id, current_user.id, db)

    page = await db.get(Page, page_id)
    if page is None or page.space_id != space_id:
        raise NotFoundError("Page not found")

    # Find the target version
    result = await db.execute(
        select(PageVersion).where(
            PageVersion.page_id == page_id,
            PageVersion.version == version_number,
        )
    )
    version_row = result.scalar_one_or_none()
    if version_row is None:
        raise NotFoundError(f"Version {version_number} not found")

    # Create a new version with restored body
    page.version += 1
    page.body = version_row.body
    new_version = PageVersion(
        page_id=page.id,
        version=page.version,
        body=version_row.body,
        author_id=current_user.id,
        message=f"Restored from version {version_number}",
    )
    db.add(new_version)
    await db.commit()
    await db.refresh(page)
    return {
        "id": str(page.id),
        "version": page.version,
        "message": f"Restored from version {version_number}",
    }


# ─────────────────────────────────────────────────────────────────────────────
# Page save with mention parsing (called by PATCH override in pages.py)
# ─────────────────────────────────────────────────────────────────────────────

@router.post("/spaces/{space_id}/pages/{page_id}/parse-mentions")
async def trigger_mention_parsing(
    space_id: UUID,
    page_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Manually re-parse mentions from the current page body."""
    space = await db.get(Space, space_id)
    if space is None:
        raise NotFoundError("Space not found")
    await _require_workspace_member(space.workspace_id, current_user.id, db)

    page = await db.get(Page, page_id)
    if page is None or page.space_id != space_id:
        raise NotFoundError("Page not found")

    notified = await parse_and_notify_mentions(
        db, page.body, page.id, page.title, current_user.id
    )
    return {"notified_count": len(notified)}
