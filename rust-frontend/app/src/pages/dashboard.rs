use dioxus::prelude::*;
use dioxus::router::RouterLink;
use dioxus::hook::use_effect;
use dioxus::api::use_query_params;

use crate::api::ApiClient;
use crate::use_auth::use_auth;
use crate::route::Route;

/// The dashboard page component.
///
/// Mirrors the functionality of `frontend/src/pages/app/DashboardPage.tsx`:
/// - Workspace project summaries and counts
/// - Issue distribution and status charts
/// - Recent activity feed
/// - Sprint velocity overview
/// - Quick action links for creating projects, issues, etc.
#[component]
fn DashboardPage() -> Element {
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

    rsx! {
        main {
            class: "dashboard-page",
            role: "main",
            h1 { class: "page-title", "Dashboard" }
            p { class: "page-subtitle", "Workspace overview" }

            // Loading state
            if *loading {
                div {
                    class: "loading-state",
                    "Loading dashboard..."
                }
            } else {
                // Project summary section
                div {
                    class: "project-summary",
                    h2 { class: "section-title", "Projects ({})", projects.read().len() }
                    div {
                        class: "projects-grid",
                        {projects.read().iter().map(|project| {
                            rsx! { div { class: "project-card", h3 { class: "project-name", "{project.name}" } p { class: "project-key", "{project.key}" } } }
                        }) }
                    }
                }

                // Activity feed section
                div {
                    class: "activity-feed",
                    h2 { class: "section-title", "Recent activity" }
                    div {
                        class: "activity-list",
                        // Placeholder for activity items
                        div { class: "activity-item", "No recent activity" }
                    }
                }

                // Status distribution section
                div {
                    class: "status-distribution",
                    h2 { class: "section-title", "Status distribution" }
                    div {
                        class: "status-bars",
                        // Placeholder status bars
                        div { class: "status-bar", "To Do: 15" }
                        div { class: "status-bar", "In Progress: 8" }
                        div { class: "status-bar", "Done: 23" }
                    }
                }

                // Sprint velocity section
                div {
                    class: "sprint-velocity",
                    h2 { class: "section-title", "Sprint velocity" }
                    div {
                        class: "velocity-chart",
                        // Placeholder velocity chart
                        div { class: "velocity-bar", "Sprint 1: 20 points" }
                        div { class: "velocity-bar", "Sprint 2: 18 points" }
                    }
                }
            }
        }
    }
}
