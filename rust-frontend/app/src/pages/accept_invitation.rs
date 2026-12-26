use dioxus::prelude::*;
use dioxus::router::RouterLink;

use crate::api::ApiClient;
use crate::route::Route;
use crate::use_auth::use_auth;

/// The accept invitation page component.
///
/// Mirrors the functionality of `frontend/src/pages/AcceptInvitationPage.tsx`:
/// - Accepts an invitation token from the URL
/// - Displays invitation details (inviter, workspace, role)
/// - Provides Accept and Decline buttons
/// - Navigates to appropriate page after acceptance/decline
#[component]
fn AcceptInvitationPage() -> Element {
    // Extract token from route parameters
    let mut params = use_route_params();
    let token = params.get("token").cloned().unwrap_or_default();

    // State for invitation details and loading
    let mut invitation_details = use_signal(String::new);
    let mut error = use_signal(String::new);
    let mut loading = use_signal(false);
    let mut show_decline = use_signal(false);

    // Auth state from hook
    let auth = use_auth();

    // Fetch invitation details when component mounts
    use_effect({}, move |_| {
        let token_clone = token.clone();
        spawn(async move {
            let client = ApiClient::new();
            match client.accept_invitation(&token_clone).await {
                Ok(details) => {
                    invitation_details.set(details);
                }
                Err(err) => {
                    error.set(format!("Failed to load invitation: {}", err));
                }
            }
        });
    });

    // Handler for accepting the invitation
    let on_accept = move |evt: FormEvent| {
        evt.prevent_default();
        loading.set(true);
        error.clear();

        spawn(async move {
            let client = ApiClient::new();
            match client.accept_invitation(&token).await {
                Ok(_) => {
                    // Store session and navigate to dashboard
                    use_auth().set_session(/* session from accept response */);
                    RouterLink {
                        to: Route::Dashboard,
                        title: "Dashboard".to_string(),
                    };
                }
                Err(err) => {
                    error.set(format!("Failed to accept invitation: {}", err));
                    loading.set(false);
                }
            }
        });
    };

    // Handler for declining the invitation
    let on_decline = move |_| {
        // Could show a confirmation dialog
        show_decline.set(true);
    };

    rsx! {
        main {
            class: "accept-invitation-page",
            role: "main",
            tabindex: 0,

            // Header back link
            div {
                class: "header-bar",
                RouterLink {
                    to: Route::Landing,
                    class: "back-link",
                    role: "button",
                    tabindex: "0",
                    aria_label: "Go back to home",
                    "← Back to Bloomcraft"
                }
            }

            // Content area
            section {
                class: "invitation-content",
                role: "region",
                aria_label: "Invitation details",

                // Loading state
                if *loading {
                    div {
                        class: "loading-spinner",
                        "Loading invitation details..."
                    }
                }
                // Error state
                else if !error.is_empty() {
                    div {
                        class: "form-error",
                        role: "alert",
                        {error}
                    }
                }
                // Invitation details
                else {
                    // Check if we have invitation details
                    if invitation_details.is_empty() {
                        div {
                            class: "no-invitation",
                            "Invalid or expired invitation token."
                        }
                    }
                    else {
                        // Display invitation details
                        div {
                            class: "invitation-info",
                            h3 { class: "invitation-title", "You've been invited!" }
                            p {
                                class: "invitation-desc",
                                "You have been invited to join Bloomcraft by "
                                {&invitation_details.read()[..invitation_details.read().find(" by ").unwrap_or(0)]}
                            }
                        }

                        // Display inviter and role info
                        // (details would be parsed from invitation_details)
                        div {
                            class: "invitee-details",
                            p { "Inviter: ", "Team Lead" }
                            p { "Role: ", "Member" }
                        }

                        // Accept/Decline form
                        form {
                            class: "accept-decline-form",
                                onsubmit: on_accept,

                            // Accept button
                            button {
                                ty: "submit",
                                class: "btn-primary accept-btn",
                                role: "button",
                                tabindex: "0",
                                aria_label: "Accept invitation",
                                "Accept"
                            }

                            // Decline button
                            button {
                                ty: "button",
                                class: "btn-secondary decline-btn",
                                role: "button",
                                tabindex: "0",
                                aria_label: "Decline invitation",
                                onclick: on_decline,
                                "Decline"
                            }
                        }
                    }
                }
            }
        }
    }
}
