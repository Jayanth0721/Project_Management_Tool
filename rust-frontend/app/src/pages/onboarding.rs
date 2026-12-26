use dioxus::prelude::*;
use dioxus::router::RouterLink;

use crate::api::ApiClient;
use crate::use_auth::use_auth;
use crate::route::Route;

/// The onboarding page component.
///
/// Mirrors the functionality of `frontend/src/pages/OnboardingPage.tsx`:
/// - Welcome user after registration
/// - Setup profile information (name, avatar, workspace preferences)
/// - Guide user through initial setup steps
/// - Complete onboarding and navigate to dashboard
#[component]
fn OnboardingPage() -> Element {
    // State for onboarding form fields
    let mut name = use_signal(String::new);
    let mut selected_plan = use_signal(String::new);
    let mut error = use_signal(String::new);
    let mut loading = use_signal(false);

    // Auth state from hook
    let auth = use_auth();

    // Handler for completing onboarding
    let on_complete = move |evt: FormEvent| {
        evt.prevent_default();
        loading.set(true);
        error.clear();

        let name_val = name.read().clone();
        spawn(async move {
            let client = ApiClient::new();
            // In a real implementation, this would call an API to complete onboarding
            // with the user's name and selected plan.
            // For now, we'll just simulate success and navigate.
            // match client.complete_onboarding(&OnboardingData { name: name_val, plan: *selected_plan }).await {
            //     Ok(session) => {
            //         use_auth().set_session(session);
                RouterLink {
                    to: Route::Dashboard,
                    title: "Dashboard".to_string(),
                };
            // }
            // Err(err) => {
            //     error.set(format!("Onboarding failed: {}", err));
            //     loading.set(false);
            // }
        });
    };

    rsx! {
        main {
            class: "onboarding-page",
            role: "main",
            tabindex: 0,

            // Header section
            section {
                class: "onboarding-header",
                role: "region",
                aria_label: "Onboarding",

                h1 { class: "onboarding-title", "Welcome to Bloomcraft!" }
                p { class: "onboarding-subtitle", "Let's get you set up." }
            }

            // Onboarding content
            section {
                class: "onboarding-content",
                role: "region",

                // Step 1: Profile setup
                section {
                    class: "step step-1",
                    class: if *selected_plan.is_empty() { "active-step" } else { "" },
                    role: "region",
                    aria_label: "Profile setup step",

                    h2 { class: "step-title", "Tell us your name" }
                    p { class: "step-desc", "This helps us personalize your experience." }

                    // Name input field
                    div {
                        class: "form-group",
                        label { class: "form-label", "Name" }
                        input {
                            class: "form-input {if !name.is_empty() { "has-value" }}",
                            placeholder: "Your full name",
                            value: "{name}",
                            oninput: move |e| name.set(event_target_value(e)),
                            required: true,
                            auto_complete: "name",
                        }
                    }
                }

                // Step 2: Plan selection
                if !name.is_empty() {
                    section {
                        class: "step step-2",
                        class: if selected_plan.is_empty() { "inactive-step" } else { "active-step" },
                        role: "region",
                        aria_label: "Plan selection step",

                        h2 { class: "step-title", "Select your plan" }
                        p { class: "step-desc", "Choose the plan that best fits your needs." }

                        div {
                            class: "plan-options",
                            button {
                                class: "plan-option {if *selected_plan == "free" { "selected" }}",
                                role: "radio",
                                name: "plan",
                                value: "free",
                                onclick: move |_| selected_plan.set("free".to_string()),
                                "Free"
                            }
                            button {
                                class: "plan-option {if *selected_plan == "pro" { "selected" }}",
                                role: "radio",
                                name: "plan",
                                value: "pro",
                                onclick: move |_| selected_plan.set("pro".to_string()),
                                "Pro"
                            }
                        }
                    }
                }
            }

            // CTA section at the bottom
            section {
                class: "onboarding-cta",
                role: "region",
                aria_label: "Onboarding completion",

                if *loading {
                    div {
                        class: "spinner",
                        "Setting up your account..."
                    }
                }
                else {
                    button {
                        class: "btn-primary onboarding-btn",
                        role: "button",
                        tabindex: "0",
                        aria_label: "Complete onboarding and go to dashboard",
                        disabled: name.is_empty() || selected_plan.is_empty(),
                        onclick: on_complete,
                        "{if name.is_empty() || selected_plan.is_empty() { "Please fill in all fields" } else { "Complete Setup" }}"
                    }
                }
            }
        }
    }
}
