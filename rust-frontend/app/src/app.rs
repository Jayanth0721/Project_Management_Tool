use dioxus::prelude::*;
use std::sync::Arc;

use crate::{
    api::ApiClient,
    model::{AuthState, SessionPreferences},
    route::Route,
};

#[component]
pub fn App() -> Element {
    use_context_provider(|| Signal::new(AuthState::default()));
    use_context_provider(|| Signal::new(SessionPreferences::default()));
    use_context_provider(|| Arc::new(ApiClient::for_current_platform()));

    rsx! {
        document::Link { rel: "stylesheet", href: asset!("/assets/style.css") }
        Router::<Route> {}
    }
}

fn unix_time_ms() -> u64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|duration| duration.as_millis() as u64)
        .unwrap_or_default()
}

fn session_storage_notice() -> String {
    "Session tokens stay in memory only. Sign in again after closing or reloading the app.".into()
}

fn validate_password(password: &str) -> [bool; 3] {
    [
        password.chars().count() >= 6,
        password.chars().any(|character| character.is_ascii_alphabetic()),
        password.chars().any(|character| character.is_ascii_digit()),
    ]
}

#[component]
pub fn Landing() -> Element {
    let auth = use_context::<Signal<AuthState>>();

    rsx! {
        main { class: "site-shell",
            header { class: "site-header",
                Link { class: "brand", to: Route::Landing {}, "Bloomcraft" }
                nav { "aria-label": "Main navigation",
                    a { href: "#features", "Features" }
                    Link { to: Route::Login {}, "Sign in" }
                    Link { class: "button button-primary button-small", to: Route::Register {}, "Get started" }
                }
            }
            section { class: "hero",
                div { class: "hero-copy",
                    p { class: "eyebrow", "Projects and knowledge, together" }
                    h1 { "Make good work ", em { "flow together." } }
                    p { class: "hero-description",
                        "Plan projects, keep team knowledge close, and make progress easier to see — all in one shared workspace."
                    }
                    div { class: "hero-actions",
                        Link { class: "button button-primary", to: Route::Register {}, "Create your workspace" }
                        Link { class: "button button-secondary", to: Route::Login {}, "Sign in" }
                    }
                    if let Some(user) = auth().user {
                        p { class: "notice notice-success", "Signed in as {user.full_name}. Workspace pages are still available in the existing React app." }
                    }
                    if let Some(warning) = auth().warning {
                        p { class: "notice", "{warning}" }
                    }
                }
                div { class: "preview-card", id: "features",
                    div { class: "preview-topbar",
                        span { class: "brand-mark", "B" }
                        span { "Bloomcraft workspace" }
                        span { class: "preview-tag", "PROJECT BOARD" }
                    }
                    div { class: "preview-content",
                        p { class: "eyebrow", "WEBSITE REFRESH" }
                        h2 { "A clearer view of the work." }
                        div { class: "preview-columns",
                            article { class: "preview-column",
                                h3 { "TO DO" }
                                p { "Update onboarding guide" }
                                p { "Review design feedback" }
                            }
                            article { class: "preview-column preview-active",
                                h3 { "IN PROGRESS" }
                                p { "Prepare onboarding flow" }
                                p { "Connect docs to issues" }
                            }
                            article { class: "preview-column",
                                h3 { "IN REVIEW" }
                                p { "Review billing settings" }
                            }
                        }
                        p { class: "preview-footer", "Projects · Team docs · Workflow automation" }
                    }
                }
            }
            section { class: "feature-strip",
                article {
                    p { class: "eyebrow", "PLAN" }
                    h2 { "Projects that stay clear" }
                    p { "Organize issues, priorities, sprints, and backlogs in a board your whole team can follow." }
                }
                article {
                    p { class: "eyebrow", "DOCUMENT" }
                    h2 { "Knowledge beside the work" }
                    p { "Write and organize team docs, and connect references back to issues." }
                }
                article {
                    p { class: "eyebrow", "AUTOMATE" }
                    h2 { "Less repetitive follow-up" }
                    p { "Create rules for common project events and keep track of what each rule did." }
                }
            }
            footer { class: "site-footer",
                span { "Bloomcraft — project planning and team knowledge, together." }
                Link { to: Route::Register {}, "Create an account" }
            }
        }
    }
}

#[component]
pub fn Login() -> Element {
    let mut auth = use_context::<Signal<AuthState>>();
    let mut session = use_context::<Signal<SessionPreferences>>();
    let api_client = use_context::<Arc<Result<ApiClient, crate::api::ApiError>>>();
    let navigator = use_navigator();
    let mut email = use_signal(String::new);
    let mut password = use_signal(String::new);
    let mut show_password = use_signal(|| false);
    let mut loading = use_signal(|| false);
    let mut error = use_signal(|| None::<String>);

    let onsubmit = move |event: FormEvent| {
        event.prevent_default();
        if loading() {
            return;
        }

        let email_value = email().trim().to_owned();
        let password_value = password();
        loading.set(true);
        error.set(None);

        spawn(async move {
            let result = match api_client.as_ref() {
                Ok(client) => client
                    .login(&email_value, &password_value)
                    .await
                    .map_err(|error| error.user_message()),
                Err(error) => Err(error.user_message()),
            };

            match result {
                Ok(response) => {
                    let (tokens, user) = response.into_parts();
                    auth.set(AuthState {
                        tokens: Some(tokens),
                        user: Some(user),
                        is_loading: false,
                        warning: Some(session_storage_notice()),
                    });
                    session.with_mut(|preferences| {
                        preferences.login_time_unix_ms = Some(unix_time_ms());
                    });
                    navigator.push(Route::Landing {});
                }
                Err(error_value) => error.set(Some(error_value)),
            }
            loading.set(false);
        });
    };

    rsx! {
        main { class: "auth-shell",
            Link { class: "auth-brand", to: Route::Landing {}, "Bloomcraft" }
            section { class: "auth-card",
                p { class: "eyebrow", "YOUR WORKSPACE, IN FOCUS" }
                h1 { "Welcome back" }
                p { class: "auth-description", "Sign in to continue to your team workspace." }
                if let Some(message) = error() {
                    p { class: "notice notice-error", role: "alert", "{message}" }
                }
                form { class: "auth-form", onsubmit,
                    label { r#for: "login-email", "Email" }
                    input {
                        id: "login-email",
                        name: "email",
                        r#type: "email",
                        autocomplete: "email",
                        placeholder: "you@example.com",
                        value: "{email}",
                        required: true,
                        oninput: move |event| email.set(event.value()),
                    }
                    label { r#for: "login-password", "Password" }
                    div { class: "password-control",
                        input {
                            id: "login-password",
                            name: "password",
                            r#type: if show_password() { "text" } else { "password" },
                            autocomplete: "current-password",
                            placeholder: "Enter your password",
                            value: "{password}",
                            required: true,
                            oninput: move |event| password.set(event.value()),
                        }
                        button {
                            class: "password-toggle",
                            r#type: "button",
                            "aria-label": if show_password() { "Hide password" } else { "Show password" },
                            onclick: move |_| show_password.set(!show_password()),
                            if show_password() { "Hide" } else { "Show" }
                        }
                    }
                    button { class: "button button-primary button-wide", r#type: "submit", disabled: loading(),
                        if loading() { "Signing in..." } else { "Sign in" }
                    }
                }
                p { class: "auth-switch",
                    "Don't have an account? "
                    Link { to: Route::Register {}, "Create one" }
                }
                if let Some(warning) = auth().warning {
                    p { class: "notice", "{warning}" }
                }
            }
        }
    }
}

#[component]
pub fn Register() -> Element {
    let mut auth = use_context::<Signal<AuthState>>();
    let mut session = use_context::<Signal<SessionPreferences>>();
    let api_client = use_context::<Arc<Result<ApiClient, crate::api::ApiError>>>();
    let navigator = use_navigator();
    let mut full_name = use_signal(String::new);
    let mut email = use_signal(String::new);
    let mut password = use_signal(String::new);
    let mut show_password = use_signal(|| false);
    let mut loading = use_signal(|| false);
    let mut error = use_signal(|| None::<String>);
    let checks = validate_password(&password());
    let password_is_valid = checks.into_iter().all(|check| check);

    let onsubmit = move |event: FormEvent| {
        event.prevent_default();
        if loading() {
            return;
        }
        if !validate_password(&password()).into_iter().all(|check| check) {
            error.set(Some("Choose a password with at least 6 characters, one letter, and one number.".into()));
            return;
        }

        let name_value = full_name().trim().to_owned();
        let email_value = email().trim().to_owned();
        let password_value = password();
        loading.set(true);
        error.set(None);

        spawn(async move {
            let result = match api_client.as_ref() {
                Ok(client) => client
                    .register(&email_value, &name_value, &password_value)
                    .await
                    .map_err(|error| error.user_message()),
                Err(error) => Err(error.user_message()),
            };

            match result {
                Ok(response) => {
                    let (tokens, user) = response.into_parts();
                    auth.set(AuthState {
                        tokens: Some(tokens),
                        user: Some(user),
                        is_loading: false,
                        warning: Some(session_storage_notice()),
                    });
                    session.with_mut(|preferences| {
                        preferences.login_time_unix_ms = Some(unix_time_ms());
                    });
                    navigator.push(Route::Landing {});
                }
                Err(error_value) => error.set(Some(error_value)),
            }
            loading.set(false);
        });
    };

    rsx! {
        main { class: "auth-shell",
            Link { class: "auth-brand", to: Route::Landing {}, "Bloomcraft" }
            section { class: "auth-card",
                p { class: "eyebrow", "START WITH YOUR TEAM" }
                h1 { "Create your account" }
                p { class: "auth-description", "Bring your projects and team knowledge together." }
                if let Some(message) = error() {
                    p { class: "notice notice-error", role: "alert", "{message}" }
                }
                form { class: "auth-form", onsubmit,
                    label { r#for: "register-name", "Full name" }
                    input {
                        id: "register-name",
                        name: "full_name",
                        r#type: "text",
                        autocomplete: "name",
                        placeholder: "Jane Smith",
                        value: "{full_name}",
                        required: true,
                        oninput: move |event| full_name.set(event.value()),
                    }
                    label { r#for: "register-email", "Email" }
                    input {
                        id: "register-email",
                        name: "email",
                        r#type: "email",
                        autocomplete: "email",
                        placeholder: "you@example.com",
                        value: "{email}",
                        required: true,
                        oninput: move |event| email.set(event.value()),
                    }
                    label { r#for: "register-password", "Password" }
                    div { class: "password-control",
                        input {
                            id: "register-password",
                            name: "password",
                            r#type: if show_password() { "text" } else { "password" },
                            autocomplete: "new-password",
                            placeholder: "Create a secure password",
                            value: "{password}",
                            required: true,
                            oninput: move |event| password.set(event.value()),
                        }
                        button {
                            class: "password-toggle",
                            r#type: "button",
                            "aria-label": if show_password() { "Hide password" } else { "Show password" },
                            onclick: move |_| show_password.set(!show_password()),
                            if show_password() { "Hide" } else { "Show" }
                        }
                    }
                    ul { class: "password-checks",
                        li { class: if checks[0] { "check-passed" } else { "" }, "At least 6 characters" }
                        li { class: if checks[1] { "check-passed" } else { "" }, "At least one letter" }
                        li { class: if checks[2] { "check-passed" } else { "" }, "At least one number" }
                    }
                    button { class: "button button-primary button-wide", r#type: "submit", disabled: loading() || !password_is_valid,
                        if loading() { "Creating account..." } else { "Create account" }
                    }
                }
                p { class: "auth-switch",
                    "Already have an account? "
                    Link { to: Route::Login {}, "Sign in" }
                }
                if let Some(warning) = auth().warning {
                    p { class: "notice", "{warning}" }
                }
            }
        }
    }
}

#[component]
pub fn NotFound(segments: Vec<String>) -> Element {
    rsx! {
        main { class: "auth-shell",
            section { class: "auth-card",
                h1 { "Page not found" }
                p { "No page matches /{segments.join(\"/\")}" }
                Link { class: "button button-primary", to: Route::Landing {}, "Return home" }
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::validate_password;

    #[test]
    fn password_validation_requires_length_letter_and_number() {
        assert_eq!(validate_password("abc12"), [false, true, true]);
        assert_eq!(validate_password("abcdef"), [true, true, false]);
        assert_eq!(validate_password("123456"), [true, false, true]);
        assert_eq!(validate_password("abc123"), [true, true, true]);
    }

    #[test]
    fn password_length_counts_unicode_characters() {
        assert_eq!(validate_password("ééééé1"), [true, false, true]);
    }
}

