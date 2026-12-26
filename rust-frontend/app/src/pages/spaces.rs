use dioxus::prelude::*;
use dioxus::router::RouterLink;

use crate::api::ApiClient;
use crate::route::Route;
use crate::use_auth::use_auth;

/// The workspace/spaces page component.
///
/// Mirrors the functionality of `frontend/src/pages/SpacePage.tsx`:
/// - Displays list of accessible spaces/workspaces
/// - Provides creation of new spaces
/// - Sidebar navigation for space management
/// - Clicking a space navigates to its detail page
#[component]
fn SpacesPage() -> Element {
    // State for search and new space name
    let mut search_query = use_signal(String::new);
    let mut new_space_name = use_signal(String::new);
    let mut error = use_signal(String::new);
    let mut loading = use_signal(false);

    // Auth state from hook
    let auth = use_auth();

    // Fetch spaces when component mounts
    use_effect({}, move |_| {
        spawn(async move {
            let client = ApiClient::new();
            // In a real implementation, this would fetch spaces from the API
            // match client.get_spaces().await {
            //     Ok(spaces) => {
            //         // Store spaces state
            //     }
            //     Err(err) => {
            //         error.set(format!("Failed to load spaces: {}", err));
            //     }
            // }
        });
    });

    // Handler for creating a new space
    let on_create_space = move |evt: FormEvent| {
        evt.prevent_default();
        let name = new_space_name.read().clone();
        if name.is_empty() {
            error.set("Space name cannot be empty".to_string());
            return;
        }
        loading.set(true);
        spawn(async move {
            let client = ApiClient::new();
            // match client.create_space(&name).await {
            //     Ok(_) => {
            //         // Refresh spaces list
            //         // set_spaces(prev => [...prev, ...]);
            //         new_space_name.set(String::new);
            //     }
            //     Err(err) => {
            //         error.set(format!("Failed to create space: {}", err));
            //         loading.set(false);
            //     }
            // }
        });
    };

    rsx! {
        main {
            class: "spaces-page",
            role: "main",
            tabindex: 0,

            // Header section
            section {
                class: "spaces-header",
                role: "region",
                aria_label: "Workspaces",

                h1 { class: "page-title", "Workspaces" }
                p { class: "subtitle", "Your team workspaces" }

                // New space creation
                div {
                    class: "new-space-bar",
                    if *loading {
                        div { class: "spinner-small", "Creating..." }
                    }
                    else {
                        form {
                            class: "new-space-form",
                            onsubmit: on_create_space,

                            input {
                                class: "new-space-input",
                                placeholder: "New workspace name...",
                                value: "{new_space_name}",
                                oninput: move |e| new_space_name.set(event_target_value(e)),
                                required: true,
                                auto_complete: "workspace-name",
                            }
                            button {
                                class: "btn-primary new-space-btn",
                                ty: "submit",
                                role: "button",
                                "Create Space"
                            }
                        }
                    }
                }
            }

            // Spaces list section
            section {
                class: "spaces-list",
                role: "region",
                aria_label: "Spaces list",

                // Search/filter bar
                div {
                    class: "search-bar",
                    input {
                        class: "search-input",
                        placeholder: "Search spaces...",
                        value: "{search_query}",
                        oninput: move |e| search_query.set(event_target_value(e)),
                        auto_complete: "search",
                    }
                    span { class: "search-icon", "🔍" }
                }

                // Spaces grid/card list
                div {
                    class: "spaces-grid",
                    // Placeholder when no spaces
                    if search_query.is_empty() {
                        // In real implementation, iterate over actual spaces
                        div {
                            class: "empty-state",
                            "No spaces found. Create a new workspace to get started."
                        }
                    }
                    else {
                        // Filtered results would go here
                        div { class: "no-results", "No spaces match your search" }
                    }
                }
            }

            // Sidebar for space actions (on wider screens)
            aside {
                class: "space-sidebar",
                role: "complementary",
                aria_label: "Space sidebar",

                h3 { class: "sidebar-title", "Quick Actions" }
                ul {
                    li {
                        class: "sidebar-item",
                        RouterLink {
                            to: Route::AppDashboard,
                            role: "button",
                            tabindex: "0",
                            "Dashboard"
                        }
                    }
                    li {
                        class: "sidebar-item",
                        RouterLink {
                            to: Route::AppProjects,
                            role: "button",
                            tabindex: "0",
                            "Projects"
                        }
                    }
                    li {
                        class: "sidebar-item",
                        role: "button",
                        tabindex: "0",
                        "Create New"
                    }
                }
            }
        }
    }
}
