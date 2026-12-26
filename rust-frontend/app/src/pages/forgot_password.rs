use dioxus::prelude::*;
use dioxus::router::RouterLink;

use crate::api::ApiClient;
use crate::use_auth::use_auth;
use crate::route::Route;

/// The forgot password page component.
///
/// Mirrors the functionality of `frontend/src/pages/ForgotPasswordPage.tsx`:
/// - Email input for password reset request
/// - API call to password reset endpoint
/// - User feedback without exposing whether an account exists (for security)
/// - Success message that keeps same text whether account exists or not
#[component]
fn ForgotPasswordPage() -> Element {
    let mut email = use_signal(String::new);
    let mut error = use_signal(String::new);
    let mut success = use_signal(false);
    let mut loading = use_signal(false);

    let on_submit = move |evt: FormEvent| {
        evt.prevent_default();
        loading.set(true);
        error.clear();
        success.set(false);

        let email_val = email.clone();
        spawn(async move {
            let client = ApiClient::new();
            match client.forgot_password(&crate::api::ForgotPasswordRequest {
                email: email_val.read().clone(),
            })
            .await
            {
                Ok(()) => {
                    success.set(true);
                    loading.set(false);
                }
                Err(err) => {
                    error.set(format!("Error: {}", err));
                    loading.set(false);
                }
            }
        });
    };

    rsx! {
        main {
            class: "forgot-password-page",
            role: "main",
            h1 { class: "page-title", "Reset your password" }
            p { class: "page-subtitle", "Enter your email address below to reset your password" }

            // Form card
            div {
                class: "forgot-password-card",
                role: "form",
                aria_label: "Password reset form",

                // Success state
                if *success {
                    div {
                        class: "success-state",
                        role: "alert",
                        div { class: "success-icon", "✓" }
                        h3 { class: "success-title", "Reset link sent" }
                        p {
                            class: "success-description",
                            "If an account exists with that email address, we've sent a password reset link.",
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

                        // Submit button
                        div {
                            class: "submit-bar",
                            button {
                                ty: "submit",
                                class: "btn-primary {if *loading { "disabled" }}",
                                disabled: *loading,
                                role: "button",
                                aria_disabled: *loading,
                                "Send reset link"
                            }
                            if *loading {
                                span { class: "spinner", "Sending..." }
                            }
                        }
                    }
                }
            }
        }
    }
}
