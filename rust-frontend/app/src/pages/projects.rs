use dioxus::prelude::*;
use dioxus::router::RouterLink;
use dioxus::hook::use_effect;
use dioxus::api::use_query_params;

use crate::api::ApiClient;
use crate::use_auth::use_auth;
use crate::route::Route;

/// The projects page component.
/// 
/// Mirrors the functionality of `frontend/src/pages/app/ProjectsPage.tsx`:
/// - Workspace project listing with project cards
/// - Empty state when no projects exist
/// - API integration to fetch projects from backend
/// - Quick action link to create new project
#[component]
fn ProjectsPage() -> Element {
    let mut projects = use_signal(Vec::new);
    let mut loading = use_signal(true);
    let mut error = use_signal(String::new);
    let auth = use_auth();

    // Fetch projects on mount
    use_effect({}, move || {
        let client = ApiClient::new();
        let token = auth.read().access_token.clone();
        spawn(async move {
            match client.get_projects(&token).await {
                Ok(result) => {
                    projects.set(result.projects);
                    loading.set(false);
                }
                Err(err) => {
                    error.set(format!("Failed to load projects: {}", err));
                    loading.set(false);
                }
            }
        });
    });

    let create_project = move |_| {
        // Navigate to create project or show create form
        use_router().navigate(&Route::ProjectDetail.to_string().replace("{key}", "new"));
    };

    rsx! {
        main {
            class: "projects-page",
            role: "main",
            h1 { class: "page-title", "Projects" }
            p { class: "page-subtitle", "Your workspace projects" }

            // Toolbar
            div {
                class: "projects-toolbar",
                div {
                    class: " toolbar-actions",
                    RouterLink {
                        to: Route::ProjectDetail,
                        class: "btn-add",
                        role: "button",
                        tabindex: "0",
                        aria_label: "Create new project",
                        div { class: "icon", "➕" }
                        div { class: "label", "New Project" }
                    }
                }
            }

            // Loading state
            if *loading {
                div {
                    class: "loading-state",
                    "Loading projects..."
                }
            } else if projects.read().is_empty() {
                // Empty state
                div {
                    class: "empty-state",
                    role: "status",
                    aria_label: "No projects",
                    div { class: "empty-icon", "📋" }
                    h3 { class: "empty-title", "No projects yet" }
                    p { class: "empty-description", "Your workspace doesn't have any projects yet." }
                    p {
                        class: "empty-action",
                        "Create your first project to get started.",
                    }
                    RouterLink {
                        to: Route::ProjectDetail,
                        class: "btn-primary",
                        role: "button",
                        tabindex: "0",
                        "Create Project"
                    }
                }
            } else {
                // Project list
                div {
                    class: "project-list",
                    {projects.read().iter().map(|project| {
                        rsx! { div {
                            class: "project-card",
                            h3 { class: "project-name", "{project.name}" }
                            p { class: "project-key", "{project.key}" }
                            div {
                                class: "project-meta",
                                span { class: "status", "Active" }
                                span { class: "issue-count", "{project.issue_count} issues" }
                            }
                        } }
                    }) }
                }
            }
        }
    }
}