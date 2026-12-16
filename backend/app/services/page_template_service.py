"""Page template service — built-in templates + CRUD for custom ones."""

import json
import re
from uuid import UUID

from sqlalchemy import select, or_
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.page_template import PageTemplate
from app.models.activity import Notification

# ─────────────────────────────────────────────────────────────────────────────
# Built-in template bodies
# ─────────────────────────────────────────────────────────────────────────────

BUILTIN_TEMPLATES = [
    {
        "name": "Meeting Notes",
        "description": "Capture agenda, decisions, and action items from any meeting",
        "icon": "📝",
        "category": "Meetings",
        "body": """<h2>Meeting Details</h2>
<p><strong>Date:</strong> </p>
<p><strong>Attendees:</strong> </p>
<p><strong>Facilitator:</strong> </p>

<h2>Agenda</h2>
<ol>
  <li></li>
  <li></li>
  <li></li>
</ol>

<h2>Discussion &amp; Notes</h2>
<p></p>

<h2>Decisions Made</h2>
<ul>
  <li></li>
</ul>

<h2>Action Items</h2>
<table>
  <tr><th>Action</th><th>Owner</th><th>Due Date</th><th>Status</th></tr>
  <tr><td></td><td></td><td></td><td>🔵 Open</td></tr>
</table>

<h2>Next Meeting</h2>
<p><strong>Date:</strong> </p>
<p><strong>Agenda:</strong> </p>
""",
    },
    {
        "name": "Product Requirements Document (PRD)",
        "description": "Define the problem, goals, requirements, and success metrics for a product feature",
        "icon": "📋",
        "category": "Product",
        "body": """<h1>Product Requirements Document</h1>
<p><strong>Author:</strong> &nbsp; <strong>Status:</strong> Draft &nbsp; <strong>Version:</strong> 1.0</p>

<h2>1. Problem Statement</h2>
<p>What problem are we solving? Who is experiencing it?</p>

<h2>2. Goals &amp; Success Metrics</h2>
<ul>
  <li><strong>Goal:</strong></li>
  <li><strong>Metric:</strong></li>
</ul>

<h2>3. User Stories</h2>
<p>As a <em>[user type]</em>, I want to <em>[goal]</em> so that <em>[reason]</em>.</p>

<h2>4. Functional Requirements</h2>
<ol>
  <li></li>
  <li></li>
</ol>

<h2>5. Non-functional Requirements</h2>
<ul>
  <li><strong>Performance:</strong></li>
  <li><strong>Security:</strong></li>
  <li><strong>Accessibility:</strong></li>
</ul>

<h2>6. Out of Scope</h2>
<ul>
  <li></li>
</ul>

<h2>7. Open Questions</h2>
<ul>
  <li></li>
</ul>
""",
    },
    {
        "name": "Sprint Retrospective",
        "description": "What went well, what didn't, and how to improve next sprint",
        "icon": "🔁",
        "category": "Meetings",
        "body": """<h2>Sprint Retrospective</h2>
<p><strong>Sprint:</strong> &nbsp; <strong>Date:</strong> &nbsp; <strong>Team:</strong></p>

<h2>⭐ What Went Well</h2>
<ul>
  <li></li>
  <li></li>
</ul>

<h2>⚠️ What Could Be Better</h2>
<ul>
  <li></li>
  <li></li>
</ul>

<h2>💡 Action Items</h2>
<table>
  <tr><th>Action</th><th>Owner</th><th>By When</th></tr>
  <tr><td></td><td></td><td></td></tr>
</table>

<h2>😊 Team Health Check</h2>
<p>Overall mood: 🟢 Good / 🟡 Okay / 🔴 Struggling</p>
""",
    },
    {
        "name": "Decision Log",
        "description": "Record important decisions, context, and rationale for future reference",
        "icon": "🔒",
        "category": "Product",
        "body": """<h2>Decision Log</h2>

<table>
  <tr>
    <th>ID</th><th>Decision</th><th>Context</th><th>Alternatives Considered</th><th>Owner</th><th>Date</th><th>Status</th>
  </tr>
  <tr>
    <td>D-001</td>
    <td></td>
    <td></td>
    <td></td>
    <td></td>
    <td></td>
    <td>✅ Decided</td>
  </tr>
</table>

<h2>Decision Detail: D-001</h2>
<p><strong>Decision:</strong></p>
<p><strong>Context &amp; Problem:</strong></p>
<p><strong>Options Considered:</strong></p>
<ol><li></li><li></li></ol>
<p><strong>Rationale:</strong></p>
<p><strong>Consequences:</strong></p>
""",
    },
    {
        "name": "Technical Design Doc",
        "description": "Architecture overview, data models, API design, and implementation plan",
        "icon": "🏗️",
        "category": "Engineering",
        "body": """<h1>Technical Design Document</h1>
<p><strong>Author:</strong> &nbsp; <strong>Reviewers:</strong> &nbsp; <strong>Status:</strong> Draft</p>

<h2>Overview</h2>
<p>One-paragraph summary of what this document describes.</p>

<h2>Background &amp; Motivation</h2>
<p>Why is this change needed? What problem does it solve?</p>

<h2>Goals</h2>
<ul><li></li></ul>

<h2>Non-Goals</h2>
<ul><li></li></ul>

<h2>Architecture</h2>
<p><em>Diagram or description of how components interact.</em></p>

<h2>Data Model</h2>
<p><em>Tables / schemas / types affected.</em></p>

<h2>API Design</h2>
<p><em>Endpoints, request/response shapes, auth requirements.</em></p>

<h2>Implementation Plan</h2>
<ol><li></li><li></li></ol>

<h2>Risks &amp; Mitigations</h2>
<ul><li></li></ul>

<h2>Open Questions</h2>
<ul><li></li></ul>
""",
    },
    {
        "name": "Blank Page",
        "description": "Start from a clean slate",
        "icon": "📄",
        "category": "General",
        "body": "<p></p>",
    },
]


# ─────────────────────────────────────────────────────────────────────────────
# Template CRUD
# ─────────────────────────────────────────────────────────────────────────────

async def seed_builtin_templates(db: AsyncSession) -> None:
    """Insert built-in templates if they don't exist yet."""
    for t in BUILTIN_TEMPLATES:
        existing = await db.execute(
            select(PageTemplate).where(
                PageTemplate.name == t["name"],
                PageTemplate.is_builtin == True,  # noqa: E712
            )
        )
        if existing.scalar_one_or_none() is None:
            tpl = PageTemplate(
                workspace_id=None,
                name=t["name"],
                description=t["description"],
                icon=t["icon"],
                category=t["category"],
                body=t["body"],
                is_builtin=True,
            )
            db.add(tpl)
    await db.commit()


async def list_templates(db: AsyncSession, workspace_id: UUID) -> list[PageTemplate]:
    """Return built-ins + custom templates for this workspace."""
    result = await db.execute(
        select(PageTemplate).where(
            or_(
                PageTemplate.is_builtin == True,  # noqa: E712
                PageTemplate.workspace_id == workspace_id,
            )
        ).order_by(PageTemplate.category, PageTemplate.name)
    )
    return list(result.scalars().all())


async def get_template(db: AsyncSession, template_id: UUID) -> PageTemplate | None:
    return await db.get(PageTemplate, template_id)


async def create_custom_template(
    db: AsyncSession, workspace_id: UUID, data: dict
) -> PageTemplate:
    tpl = PageTemplate(
        workspace_id=workspace_id,
        name=data["name"],
        description=data.get("description"),
        icon=data.get("icon", "📄"),
        category=data.get("category", "Custom"),
        body=data.get("body", ""),
        is_builtin=False,
    )
    db.add(tpl)
    await db.commit()
    await db.refresh(tpl)
    return tpl


async def delete_template(db: AsyncSession, tpl: PageTemplate) -> None:
    await db.delete(tpl)
    await db.commit()


# ─────────────────────────────────────────────────────────────────────────────
# @mention parser — notify users mentioned in page body
# ─────────────────────────────────────────────────────────────────────────────

_MENTION_RE = re.compile(r'data-mention-id="([a-f0-9\-]{36})"', re.IGNORECASE)


async def parse_and_notify_mentions(
    db: AsyncSession,
    body: str | None,
    page_id: UUID,
    page_title: str,
    actor_id: UUID,
) -> list[UUID]:
    """
    Look for data-mention-id attributes in the HTML body.
    Create a Notification for each unique mentioned user (except the author).
    Returns list of notified user IDs.
    """
    if not body:
        return []

    mentioned_ids: set[str] = set(_MENTION_RE.findall(body))
    notified: list[UUID] = []

    for uid_str in mentioned_ids:
        try:
            uid = UUID(uid_str)
        except ValueError:
            continue
        if uid == actor_id:
            continue

        notif = Notification(
            user_id=uid,
            kind="page_mention",
            payload_json=json.dumps({
                "page_id": str(page_id),
                "page_title": page_title,
                "mentioned_by": str(actor_id),
            }),
        )
        db.add(notif)
        notified.append(uid)

    if notified:
        await db.commit()

    return notified
