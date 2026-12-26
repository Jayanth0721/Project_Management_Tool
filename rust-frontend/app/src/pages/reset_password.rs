use dioxus::prelude::*;
use dioxus::router::use_router;
use dioxus::api::use_query_params;

use crate::api::ApiClient;
use crate::use_auth::use_auth;
use crate::route::Route;

/// The reset password page component.
///
/// Mirrors the functionality of `frontend/src/pages/ResetPasswordPage.tsx`:
/// - Extracts reset token from URL query parameters
/// - Provides new password and confirmation fields
/// - Calls API to reset password with valid token
/// - Success/error handling with appropriate navigation
#[component]
fn ResetPasswordPage() -> Element {
    let router = use_router();
    let mut token = use_signal(String::new);
    let mut new_password = use_signal(String::new);
    let mut confirm_password = use_signal(String::new);
    let mut error = use_signal(String::new);
    let mut loading = use_signal(false);

    // Extract token from URL on mount
    use_effect({}, move || {
        let params = use_query_params();
        let token_val = params.get("token").cloned().unwrap_or_default();
        token.set(token_val);
    });

    let on_submit = move |evt: FormEvent| {
        evt.prevent_default();
        loading.set(true);
        error.clear();

        let new_pw = new_password.read().clone();
        let confirm_pw = confirm_password.read().clone();
        let token_val = token.read().clone();

        if new_pw != confirm_pw {
            error.set("Passwords do not match".to_string());
            loading.set(false);
            return;
        }

        spawn(async move {
            let client = ApiClient::new();
            match client.reset_password(&crate::api::ResetPasswordRequest {
                token: token_val,
                new_password: new_pw,
            })
            .await
            {
                Ok(()) => {
                    // Navigate to login with success message
                    use_router().navigate(&Route::Login.to_string());
                }
                Err(err) => {
                    error.set(format!("Reset failed: {}", err));
                    loading.set(false);
                }
            }
        });
    };

    rsx! {
        main {
            class: "reset-password-page",
            role: "main",
            h1 { class: "page-title", "Reset your password" }
            p { class: "page-subtitle", "Enter a new password below" }

            // Token display (read-only)
            div {
                class: "token-display",
                if !token.is_empty() {
                    div {
                        "Token: ",
                        span { class: "token-value", "{token}" }
                    }
                } else {
                    div {
                        "Invalid or expired reset link",
                        a {
                            class: "resend-link",
                            href: "/forgot-password",
                            "Resend reset link"
                        }
                    }
                }
            }

            // Form card
            div {
                class: "reset-password-card",
                role: "form",
                aria_label: "Reset password form",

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

                    // New password field
                    div {
                        class: "form-group",
                        label { class: "form-label", "New password" }
                        div {
                            class: "input-wrapper",
                            input {
                                class: "form-input",
                                ty: "password",
                                value: "{new_password}",
                                oninput: move |e| new_password.set(event_target_value(e)),
                                placeholder: "••••••••••••••••",
                                required: true,
                            }
                        }
                    }

                    // Confirm password field
                    div {
                        class: "form-group",
                        label { class: "form-label", "Confirm new password" }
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
                                if new_password.read() != confirm_password.read() {
                                    "Passwords do not match"
                                } else {
                                    ""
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
                            "Reset password"
                        }
                        if *loading {
                            span { class: "spinner", "Resetting..." }
                        }
                    }
                }
            }
        }
    }
}
