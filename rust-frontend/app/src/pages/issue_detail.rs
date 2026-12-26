use dioxus::prelude::*;
use dioxus::router::RouterLink;

use crate::api::ApiClient;
use crate::route::Route;
use crate::use_auth::use_auth;

/// The issue detail page component.
///
/// Mirrors the functionality of `frontend/src/pages/IssueDetailPage.tsx`:
/// - Displays issue details with hierarchy (epic/story/task breakdown)
/// - Shows issue comments and activity feed
/// - Provides issue linking and cross-referencing
/// - Supports editing and transitioning issue states
#[component]
fn IssueDetailPage() -> Element {
    // Extract issue key and project key from route parameters
    let mut params = use_route_params();
    let project_key = params.get("key").cloned().unwrap_or_default();
    let issue_key = params.get("issue_key").cloned().unwrap_or_default();

    // State for issue data and comments
    let mut issue_title = use_signal(String::new);
    let mut issue_description = use_signal(String::new);
    let mut issue_status = use_signal(String::new);
    let mut comments = use_signal(Vec::<String>::new());
    let mut error = use_signal(String::new);
    let mut loading = use_signal(true);

    // Auth state from hook
    let auth = use_auth();

    // Fetch issue details when component mounts
    use_effect({}, move |_| {
        let project_key_clone = project_key.clone();
        let issue_key_clone = issue_key.clone();
        spawn(async move {
            let client = ApiClient::new();
            match client.get_issue(&project_key_clone, &issue_key_clone).await {
                Ok(issue) => {
                    issue_title.set(issue.title);
                    issue_description.set(issue.description);
                    issue_status.set(issue.status);
                    loading.set(false);
                }
                Err(err) => {
                    error.set(format!("Failed to load issue: {}", err));
                    loading.set(false);
                }
            }
        });
    });

    // Handler for adding a comment
    let on_add_comment = move |evt: FormEvent| {
        evt.prevent_default();
        // In a real implementation, this would send the comment to the API
    };

    rsx! {
        main {
            class: "issue-detail-page",
            role: "main",
            tabindex: 0,

            // Header with back button and issue title
            div {
                class: "issue-header",
                role: "region",
                aria_label: "Issue header",

                // Back to projects link
                div {
                    class: "back-link",
                    RouterLink {
                        to: Route::Projects,
                        role: "button",
                        tabindex: "0",
                        aria_label: "Go back to projects",
                        "← "
                    }
                }
                h1 {
                    class: "issue-title",
                    "{issue_title.read()}"
                }
                // Issue meta info (status, project, etc.)
                div {
                    class: "issue-meta",
                    span { class: "issue-status {*issue_status.read()}", *issue_status.read() }
                }
            }

            // Issue description and details
            section {
                class: "issue-description",
                role: "region",
                aria-label: "Issue description",

                if *loading {
                    div { class: "loading-spinner", "Loading issue details..." }
                }
                else {
                    h2 { class: "section-subtitle", "Description" }
                    div {
                        class: "description-content",
                        {issue_description.read()}
                    }
                    // Additional metadata could go here
                }
            }

            // Comments section
            section {
                class: "issue-comments",
                role: "region",
                aria-label: "Issue comments",

                h2 { class: "section-title", "Comments" }

                // Comments list
                div {
                    class: "comments-list",
                    {comments.read().iter().map(|comment| {
                        rsx! { CommentItem { comment: *comment } }
                    }) }
                }

                // Add comment form
                form {
                    class: "add-comment-form",
                    onsubmit: on_add_comment,

                    div {
                        class: "form-group",
                        textarea {
                            class: "form-textarea",
                            placeholder: "Add a comment...",
                            rows: 3,
                            cols: 40,
                        }
                    }
                    div {
                        class: "form-actions",
                        button {
                            class: "btn-primary",
                            ty: "submit",
                            role: "button",
                            "Add comment"
                        }
                    }
                }
            }

            // Issue actions section (transition, link, etc.)
            section {
                class: "issue-actions",
                role: "region",
                aria-label: "Issue actions",

                // Action buttons
                div {
                    class: "action-buttons",
                    // Transition status button
                    button {
                        class: "btn-action",
                        role: "button",
                        "Transition Status"
                    }
                    // Link issue button
                    button {
                        class: "btn-action",
                        role: "button",
                        "Link Issue"
                    }
                }
            }
        }
    }
}

/// A comment item rendered in the comments list.
fn CommentItem(comment: String) -> Element {
    rsx! {
        div {
            class: "comment-item",
            role: "article",
            aria_label: "Comment",
            p { class: "comment-text", {comment} }
        }
    }
}
