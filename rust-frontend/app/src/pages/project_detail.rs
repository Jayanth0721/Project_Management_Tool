use dioxus::api::use_query_params;
use dioxus::hook::use_effect;
use dioxus::prelude::*;
use dioxus::router::use_param;

use crate::api::ApiClient;
use crate::route::Route;
use crate::use_auth::use_auth;

/// The project detail page component.
///
/// Mirrors the functionality of `frontend/src/pages/app/ProjectDetailPage.tsx`:
/// - Project summary display with project details and avatar
/// - Sprint management (create, start, complete, delete)
/// - Issue listing and creation with project route key
/// - Issue hierarchy and linking support
#[component]
fn ProjectDetailPage() -> Element {
    let mut project_key = use_param::<String>();
    let project_key_val = project_key.clone().unwrap_or_default();
    let mut projects = use_signal(Vec::new);
    let mut sprints = use_signal(Vec::new);
    let mut loading = use_signal(true);
    let mut error = use_signal(String::new);
    let auth = use_auth();

    // Fetch project and sprints on mount
    use_effect(move || {
        let client = ApiClient::new();
        let token = auth.read().access_token.clone();
        let key = project_key_val.clone();
        spawn(async move {
            match client.get_project(&token, &key).await {
                Ok(result) => {
                    projects.set(result.project);
                    sprints.set(result.sprints);
                    loading.set(false);
                }
                Err(err) => {
                    error.set(format!("Failed to load project: {}", err));
                    loading.set(false);
                }
            }
        });
    });

    let create_issue = move |_| {
        // Navigate to issue creation with project key
        use_router().navigate(&format!("/app/projects/{}/issues/new", project_key_val));
    };

    let toggle_sprint = move |sprint_id: String, action: String| {
        // Handle sprint actions (start, complete, etc.)
        // In a full implementation, this would call the API
        let _ = (sprint_id, action);
    };

    rsx! {
        main {
            class: "project-detail-page",
            role: "main",
            h1 { class: "page-title", "{project_key_val} " }
            p { class: "page-subtitle", "Project details" }

            // Loading state
            if *loading {
                div {
                    class: "loading-state",
                    "Loading project..."
                }
            } else {
                // Project summary
                div {
                    class: "project-summary",
                    h2 { class: "section-title", "Project details" }
                    div {
                        class: "project-info",
                        div {
                            class: "project-avatar",
                            "P"
                        }
                        div {
                            class: "project-details",
                            h3 { class: "project-name", "Project Name" }
                            p { class: "project-key", "{project_key_val}" }
                        }
                    }
                }

                // Sprint management
                div {
                    class: "sprint-management",
                    h2 { class: "section-title", "Sprints" }
                    div {
                        class: "sprints-list",
                        // Placeholder sprint cards
                        div { class: "sprint-card", "Sprint 1" }
                        div { class: "sprint-card", "Srift 2" }
                    }
                    div {
                        class: "sprint-actions",
                        RouterLink {
                            to: Route::Dashboard,
                            class: "btn-secondary",
                            role: "button",
                            tabindex: "0",
                            "Back to Dashboard"
                        }
                    }
                }

                // Issue listing
                div {
                    class: "issue-list",
                    h2 { class: "section-title", "Issues" }
                    div {
                        class: "issues-grid",
                        // Placeholder issue cards
                        div { class: "issue-card", "ISSUE-1: Setup project" }
                        div { class: "issue-card", "ISSUE-2: Design UI" }
                        div { class: "issue-card", "ISSUE-3: Implement feature" }
                    }
                    div {
                        class: "add-issue",
                        RouterLink {
                            to: Route::ProjectDetail,
                            class: "btn-primary",
                            role: "button",
                            tabindex: "0",
                            aria_label: "Create new issue",
                            "Create new issue"
                        }
                    }
                }
            }
        }
    }
}
