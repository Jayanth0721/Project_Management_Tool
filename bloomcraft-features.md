Here's the full feature gap analysis between **Bloomcraft today** vs what **Bloomcraft** offer, with implementation status:

---

## 🎯 Bloomcraft Features — What to Add

### **Issue Management** *(Bloomcraft Core)*
| Feature | Priority | Status | Notes |
|---|---|---|---|
| **Issue Types** | 🔴 High | ✅ Done | Epic → Story → Task → Sub-task hierarchy with parent selector |
| **Issue Linking** | 🔴 High | ✅ Done | Blocks / Is Blocked By / Relates To / Duplicates |
| **Custom Fields** | 🔴 High | ✅ Done | Text, Number, Date, Select, Multi-select, User, URL — per project |
| **Bulk Edit** | 🟡 Medium | ✅ Done | Select up to 100 issues → change status/assignee/priority |
| **Issue Templates** | 🟡 Medium | ⏳ Deferred | Not yet implemented |
| **@mentions in comments** | 🟡 Medium | ⏳ Deferred | Comment mentions (page-level @mention via `data-mention-id` exists) |
| **Watchers** | 🟡 Medium | ⏳ Deferred | Not yet implemented |
| **Time Tracking** | 🟠 Low | ⏳ Deferred | Not yet implemented |

### **Boards & Planning** *(Bloomcraft Core)*
| Feature | Priority | Status | Notes |
|---|---|---|---|
| **Epics Board** | 🔴 High | ✅ Done | Roadmap view — timeline of epics grouped by sprint with progress bars |
| **Backlog Refinement** | 🟡 Medium | ✅ Done | Drag issues from backlog into sprints with story points |
| **Sprint Goals** | 🟡 Medium | ✅ Done | Text goal per sprint, inline edit on board |
| **WIP Limits** | 🟠 Low | ✅ Done | Per-column cap with visual blocking on Kanban board |
| **Swimlanes** | 🟠 Low | ✅ Done | Group board by assignee, epic, or priority |

### **Automation** *(Bloomcraft Automation)*
| Feature | Priority | Status | Notes |
|---|---|---|---|
| **Auto-assign rules** | 🟡 Medium | ✅ Done | Rule: Issue Created → auto-assign to user |
| **Status transitions** | 🟡 Medium | ✅ Done | Rule: All sub-tasks done → close parent issue |
| **Due date reminders** | 🟠 Low | ✅ Done | Background scanner every 6h, notifies assignee |

---

## 📚 Bloomcraft Docs Features — What to Add

### **Spaces & Pages** *(Bloomcraft Docs)*
| Feature | Priority | Status | Notes |
|---|---|---|---|
| **Page Hierarchy** | 🔴 High | ✅ Done | Parent/child pages with collapsible tree sidebar + folder icons |
| **Page Templates** | 🔴 High | ✅ Done | 6 built-in templates (Meeting Notes, PRD, Retro, Decision Log, Tech Design, Blank) + custom |
| **Page Comments** | 🟡 Medium | ✅ Done | Page-level threaded comments via CommentSection |
| **Page Versioning** | 🟡 Medium | ✅ Done | Full version history with inline preview + one-click restore |
| **Page Mentions** | 🟡 Medium | ✅ Done | `data-mention-id` parsed on save → in-app notification |
| **Collaborative Editing** | 🟠 Low | ⏳ Deferred | Requires WebSocket + OT/CRDT — not yet implemented |

### **Content & Rich Text** *(Bloomcraft Editor)*
| Feature | Priority | Status | Notes |
|---|---|---|---|
| **Slash commands in editor** | 🔴 High | ✅ Done | 15 commands: H1–H3, lists, blockquote, code block, table, divider, status badges, embed URL |
| **Embeds & macros** | 🟡 Medium | ✅ Done | Paste any URL → renders as link-preview card node |
| **Tables in editor** | 🟡 Medium | ✅ Done | Full TipTap table with header rows, resizable; add/delete rows & cols from toolbar |
| **Status badges** | 🟡 Medium | ✅ Done | Inline colored chips: TODO · IN PROGRESS · DONE · BLOCKED · REVIEW |
| **Page export** | 🟠 Low | ✅ Done | Copy as Markdown (clipboard) + Export to PDF (browser print dialog) |

### **Cross-linking Projects ↔ Docs**
| Feature | Priority | Status | Notes |
|---|---|---|---|
| **Link pages to projects** | 🔴 High | ✅ Done | "📚 Spaces" tab in ProjectDetailPage — link/unlink spaces with open ↗ |
| **Issue → Page references** | 🟡 Medium | ✅ Done | Add page links from issue with relationship type (Spec/Design/Reference/Retro/Decision/Test) |
| **Requirements traceability** | 🟠 Low | ✅ Done | "Traceability" tab on PageDetailPage — shows all issues referencing the page |

---

## 🗺️ Roadmap — Remaining Items

```
Implemented ✅
  ├── Issue hierarchy (Epic > Story > Task > Sub-task)
  ├── Issue linking (blocks/relates to/duplicates)
  ├── Custom fields per project
  ├── Bulk edit (up to 100 issues)
  ├── Epics Roadmap + Gantt
  ├── Sprint goals + WIP limits + Swimlanes
  ├── Automation rules engine (3 triggers × 4 actions)
  ├── Page hierarchy (collapsible tree sidebar)
  ├── Page templates (6 built-in + custom)
  ├── Page versioning + restore
  ├── @Mention notifications
  ├── Slash commands in editor (/table, /status, /embed, /code …)
  ├── Tables in editor (full TipTap table extension)
  ├── Status badges (TODO/IN PROGRESS/DONE/BLOCKED/REVIEW)
  ├── URL embeds (link-preview card)
  ├── Page export (Markdown copy + PDF)
  ├── Project ↔ Space linking
  ├── Issue → Page references (6 relationship types)
  └── Requirements traceability (page → issue back-refs)

Still to do ⏳
  ├── Issue templates (Bug Report, Feature Request forms)
  ├── @mentions inside issue comments
  ├── Watchers on issues
  ├── Time tracking (log hours, estimates vs actuals)
  └── Collaborative editing (WebSocket + OT/CRDT)
```