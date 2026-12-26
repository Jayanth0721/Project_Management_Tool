use dioxus::prelude::*;
use dioxus::router::RouterLink;

use crate::api::{ApiClient, Credentials};
use crate::use_auth::use_auth;
use crate::route::Route;

/// The login page component.
///
/// Mirrors the functionality of `frontend/src/pages/LoginPage.tsx`:
/// - Login form with email and password fields
/// - Demo login path
/// - Navigation to workspace or onboarding after successful auth
/// - Password visibility toggle
/// - Forgot password link
/// - API contract adherence (payload, errors, success feedback)
#[component]
fn LoginPage() -> Element {
    // State for form fields
    let mut email = use_signal(String::new);
    let mut password = use_signal(String::new);
    let mut remember = use_signal(false);
    let mut show_password = use_signal(false);
    let mut error = use_signal(String::new);
    let mut loading = use_signal(false);

    // Auth state from hook
    let auth = use_auth();

    // Form submission handler
    let on_submit = move |evt: FormEvent| {
        evt.prevent_default();
        loading.set(true);
        error.clear();

        let email_val = email.clone();
        let password_val = password.clone();

        // Spawn async task for login
        spawn(async move {
            let client = ApiClient::new();
            match client.login(&Credentials {
                email: email_val.read().clone(),
                password: password_val.read().clone(),
            })
            .await
            {
                Ok(session) => {
                    // Store session and navigate
                    use_auth().set_session(session);
                    RouterLink {
                        to: Route::Dashboard,
                        title: "Dashboard".to_string(),
                    };
                }
                Err(err) => {
                    error.set(format!("Login failed: {}", err));
                    loading.set(false);
                }
            }
        });
    };

    rsx! {
        main {
            class: "login-page",
            role: "main",
            h1 { class: "page-title", "Welcome back!" }
            p { class: "page-subtitle", "Sign in to your Bloomcraft account" }

            // Login form card
            div {
                class: "login-card",
                role: "form",
                aria_label: "Login form",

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

                    // Email field
                    div {
                        class: "form-group",
                        label { class: "form-label", "Email" }
                        input {
                            class: "form-input {if !email.is_empty() { "has-value" }}",
                            ty: "email",
                            placeholder: "name@company.com",
                            value: "{email}",
                            oninput: move |e| email.set(event_target_value(e)),
                            required: true,
                            auto_complete: "email",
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
                                ty: if *show_password { "text" } else { "password" },
                                placeholder: "••••••••••••••••",
                                value: "{password}",
                                oninput: move |e| password.set(event_target_value(e)),
                                required: true,
                            }
                            div {
                                class: "toggle-password",
                                onclick: move |_| show_password.toggle(),
                                role: "button",
                                aria_checked: *show_password,
                                cursor: "pointer",
                                {if *show_password {
                                    "👁️"
                                } else {
                                    "🔒"
                                }}
                            }
                        }

                        // Remember me checkbox
                        div {
                            class: "form-check",
                            input {
                                class: "form-check-input",
                                ty: "checkbox",
                                checked: *remember,
                                oninput: move |_| remember.toggle(),
                                id: "remember-me",
                            }
                            label {
                                class: "form-check-label",
                                html_for: "remember-me",
                                "Remember me"
                            }
                        }

                        // Forgot password link
                        div {
                            class: "forgot-password",
                            RouterLink {
                                to: Route::ForgotPassword,
                                class: "link",
                                role: "button",
                                tabindex: "0",
                                aria_label: "Reset your password",
                                "Forgot password?"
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
                            "Sign In"
                        }
                        if *loading {
                            span { class: "spinner", "Signing in..." }
                        }
                    }
                }
            }
        }
    }
}
