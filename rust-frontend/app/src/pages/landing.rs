use dioxus::prelude::*;
use dioxus::router::RouterLink;

use crate::api::ApiClient;
use crate::use_auth::use_auth;

/// The public landing page component.
/// 
/// Mirrors the functionality of `frontend/src/pages/LandingPage.tsx`:
/// - Product introduction with key feature highlights
/// - Registration and sign-in call-to-action buttons
/// - Mobile-responsive layout
/// - Keyboard-navigable section links
/// - Accessible heading structure and alternative text
#[component]
fn LandingPage() -> Element {
    // Sample feature data - in production, this would come from the API
    const FEATURES: &[(&str, &str, &str)] = &[
        (
            "📋",
            "Project Management",
            "Plan projects, track issues, and collaborate with your team in one place.",
        ),
        (
            "💬",
            "Rich Docs",
            "Create wiki pages, take notes, and document knowledge with rich text editing.",
        ),
        (
            "⚙️",
            "Automation",
            "Set up rules to automate repetitive tasks like auto-assigning issues or closing parents.",
        ),
        (
            "📊",
            "Analytics",
            "View dashboards with issue distribution, sprint velocity, and team activity.",
        ),
    ];

    use_effect({}, |_| {
        // TODO: Fetch featured content or stats from API
        // async move {
        //     let _ = ApiClient::new().get("/stats").await.ok();
        // }
    });

    rsx! {
        main {
            class: "landing-page",
            role: "main",
            tabindex: 0,

            // Hero section
            section {
                class: "hero",
                h1 { class: "hero-headline", "Bloomcraft" }
                h2 { class: "hero-tagline", "An all-in-one workspace for teams" }
                p {
                    class: "hero-subheading",
                    "Manage projects, track issues, automate workflows, and document knowledge.",
                }
            }

            // Features section
            section {
                class: "features",
                h2 { class: "section-title", "Why Bloomcraft?" }
                div {
                    class: "features-grid",
                    {FEATURES.iter().map(|(icon, title, desc)| {
                        rsx! { FeatureHighlight { icon: *icon, title: *title, description: *desc } }
                    }) }
                }
            }

            // CTA section
            section {
                class: "cta",
                h2 { class: "cta-title", "Get started in seconds" }
                CtaButtonGroup()
            }
        }
    }
}

/// Feature highlight card rendered on the landing page.
fn FeatureHighlight(icon: &'static str, title: &'static str, description: &'static str) -> Element {
    rsx! {
        div {
            class: "feature-highlight",
            role: "region",
            aria_label: title,
            div {
                class: "feature-icon",
                Emoji { name: icon }
            }
            div {
                class: "feature-content",
                h3 { class: "feature-title", {title} }
                p { class: "feature-description", {description} }
            }
        }
    }
}

/// Call-to-action button group at the bottom of the landing page.
fn CtaButtonGroup() -> Element {
    rsx! {
        div {
            class: "cta-buttons",
            RouterLink {
                to: Route::Register,
                class: "btn-primary",
                role: "button",
                tabindex: "0",
                aria_label: "Create a new Bloomcraft account",
                div { class: "btn-content", "Create Free Account" }
            }
            RouterLink {
                to: Route::Login,
                class: "btn-secondary",
                role: "button",
                tabindex: "0",
                aria_label: "Sign in to existing Bloomcraft account",
                div { class: "btn-content", "Sign In" }
            }
        }
    }
}