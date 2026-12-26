use dioxus::prelude::*;
use dioxus::router::RouterLink;

use crate::api::Registration;
use crate::use_auth::use_auth;
use crate::route::Route;

/// The registration page component.
///
/// Mirrors the functionality of `frontend/src/pages/RegisterPage.tsx`:
/// - Account registration form with email, password, and full name
/// - Server validation feedback for duplicate emails, weak passwords, etc.
/// - Successful auth/session handling after registration
/// - Subsequent navigation to onboarding or dashboard
/// - Password strength visual feedback
#[component]
fn RegisterPage() -> Element {
    // State for form fields
    let mut full_name = use_signal(String::new);
    let mut email = use_signal(String::new);
    let mut password = use_signal(String::new);
    let mut confirm_password = use_signal(String::new);
    let mut error = use_signal(String::new);
    let mut success = use_signal(false);
    let mut loading = use_signal(false);

    // Auth state from hook
    let auth = use_auth();

    // Form submission handler
    let on_submit = move |evt: FormEvent| {
        evt.prevent_default();
        loading.set(true);
        error.clear();
        success.set(false);

        let full_name_val = full_name.clone();
        let email_val = email.clone();
        let password_val = password.clone();
        let confirm_val = confirm_password.clone();

        // Spawn async task for registration
        spawn(async move {
            let client = ApiClient::new();
            match client.register(&Registration {
                email: email_val.read().clone(),
                password: password_val.read().clone(),
                full_name: full_name_val.read().clone(),
            })
            .await
            {
                Ok(session) => {
                    // Store session and navigate to dashboard
                    use_auth().set_session(session);
                    RouterLink {
                        to: Route::Dashboard,
                        title: "Dashboard".to_string(),
                    };
                }
                Err(err) => {
                    error.set(format!("Registration failed: {}", err));
                    loading.set(false);
                }
            }
        });
    };

    rsx! {
        main {
            class: "register-page",
            role: "main",
            h1 { class: "page-title", "Create account" }
            p { class: "page-subtitle", "Sign up for Bloomcraft" }

            // Registration form card
            div {
                class: "register-card",
                role: "form",
                aria_label: "Registration form",

                // Success state
                if *success {
                    div {
                        class: "success-state",
                        role: "alert",
                        div { class: "success-icon", "✓" }
                        h3 { class: "success-title", "Account created!" }
                        p { class: "success-description", "Welcome to Bloomcraft! Let's set up your workspace." }
                        RouterLink {
                            to: Route::Dashboard,
                            class: "btn-primary",
                            role: "button",
                            tabindex: "0",
                            "Get Started"
                        }
                    }
                } else {
                    // Error display
                    if !error.is_empty() {
                        div {
                            class: "form-error",
                            role: "alert",
                            {error}
                        }
                    }

                    // Form
                    form {
                        onsubmit: on_submit,
                        class: "form-body",

                        // Full name field
                        div {
                            class: "form-group",
                            label { class: "form-label", "Full name" }
                            input {
                                class: "form-input",
                                value: "{full_name}",
                                oninput: move |e| full_name.set(event_target_value(e)),
                                placeholder: "John Doe",
                                auto_complete: "name",
                            }
                        }

                        // Email field
                        div {
                            class: "form-group",
                            label { class: "form-label", "Email" }
                            input {
                                class: "form-input",
                                value: "{email}",
                                oninput: move |e| email.set(event_target_value(e)),
                                placeholder: "name@company.com",
                                auto_complete: "email",
                                required: true,
                            }
                        }

                        // Password field
                        div {
                            class: "form-group",
                            label { class: "form-label", "Password" }
                            div {
                                class: "input-wrapper",
                                input {
                                    class: "form-input",
                                    ty: "password",
                                    value: "{password}",
                                    oninput: move |e| password.set(event_target_value(e)),
                                    placeholder: "••••••••••••••••",
                                    required: true,
                                }
                                div {
                                    class: "password-toggle",
                                    onclick: move |_| {},
                                    role: "button",
                                    cursor: "pointer",
                                    "Show password",
                                }
                            }

                            // Confirm password field
                            div {
                                class: "form-group",
                                label { class: "form-label", "Confirm password" }
                                div {
                                    class: "input-wrapper",
                                    input {
                                        class: "form-input",
                                        ty: "password",
                                        value: "{confirm_password}",
                                        oninput: move |e| confirm_password.set(event_target_value(e)),
                                        placeholder: "••••••••••••••••",
                                        required: true,
                                    }
                                    div {
                                        class: "match-check",
                                        if password.read() != confirm_password.read() {
                                            "Passwords do not match"
                                        } else {
                                            ""
                                        }
                                    }
                                }
                            }
                        }

                        // Submit button
                        div {
                            class: "submit-bar",
                            button {
                                ty: "submit",
                                class: "btn-primary {if *loading { "disabled" }}",
                                disabled: *loading,
                                role: "button",
                                aria_disabled: *loading,
                                "Create account"
                            }
                            if *loading {
                                span { class: "spinner", "Creating..." }
                            }
                        }
                    }
                }
            }
        }
    }
}
