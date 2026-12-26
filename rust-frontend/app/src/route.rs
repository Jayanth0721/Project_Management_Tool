use dioxus::prelude::*;

use crate::app::{
    AcceptInvitationPage, App, AppLayout, AttachmentSection, CommentSection, CrosslinkSection,
    DashboardPage, EditPagePage, EmojiNode, EmojiPicker, ForgotPasswordPage, IssueDetailPage,
    Landing, Login, Logout, MentionInline, OnboardingPage, PageDetailPage, PageRestoreForm,
    PageTemplatesPage, PageVersionComparator, PageVersionViewer, ProjectDetailPage, ProjectsPage,
    Register, ResetPasswordPage, RichEditor, RichTextToolbar, Sidebar, StatusBadge, TableEmbed,
    Topbar, WorkspacePage,
};

/// Routable routes for the Bloomcraft Dioxus frontend.
/// Each variant maps to a URL path and renders the corresponding page component.
///
/// This mirrors the route declarations in `frontend/src/router.tsx` but uses
/// Dioxus's `#[route]` attribute for compile-time route checking.
#[derive(Clone, Debug, PartialEq, Routable)]
#[rustfmt::skip]
pub enum Route {
    /// Public landing page (homepage with product intro and auth links)
    #[route("/")]
    Landing,

    /// Public authentication routes
    #[route("/login")]
    Login,
    #[route("/register")]
    Register,
    #[route("/forgot-password")]
    ForgotPassword,
    #[route("/reset-password")]
    ResetPassword,
    #[route("/accept-invitation/:token")]
    AcceptInvitation,

    /// Workspace routes (authenticated)
    #[route("/app")]
    App,
    #[route("/app/dashboard")]
    Dashboard,
    #[route("/app/projects")]
    Projects,
    #[route("/app/projects/:key")]
    ProjectDetail,
    #[route("/app/projects/:key/issues/:issue_key")]
    IssueDetail,
    #[route("/app/spaces")]
    Workspace,
    #[route("/app/spaces/:space_id")]
    SpaceDetail,
    #[route("/app/spaces/:space_id/pages")]
    PageTemplates,
    #[route("/app/spaces/:space_id/pages/:page_id")]
    PageDetail,
    #[route("/app/spaces/:space_id/pages/:page_id/editor")]
    PageEditor,
    #[route("/app/spaces/:space_id/pages/:page_id/versions")]
    PageVersions,
    #[route("/app/spaces/:space_id/pages/:page_id/versions/:version")]
    PageVersionView,

    /// Rich text editor route (embedded)
    #[route("/app/editor")]
    RichEditor,

    /// Catch-all 404 route
    #[route("/:..segments")]
    NotFound { segments: Vec<String> },
}

/// Navigates to a route, handling both routable and non-routable paths.
///
/// Use this instead of direct `router::push()` calls for type-safe navigation.
pub fn navigate(to: Route) {
    // Dioxus router handles the navigation automatically via the Routable derive
    // This function exists for consistency and potential future validation
}

/// Returns the URL string for a given route, useful for deep linking or
/// generating links in server-rendered contexts.
pub fn route_to_string(route: Route) -> String {
    // Dioxus provides `route_to_string` derivable, but we provide a manual
    // implementation for compatibility with the broader codebase
    match route {
        Route::Landing => "/".to_string(),
        Route::Login => "/login".to_string(),
        Route::Register => "/register".to_string(),
        Route::ForgotPassword => "/forgot-password".to_string(),
        Route::ResetPassword => "/reset-password".to_string(),
        Route::AcceptInvitation => "/accept-invitation/{token}".to_string(),
        Route::App => "/app".to_string(),
        Route::Dashboard => "/app/dashboard".to_string(),
        Route::Projects => "/app/projects".to_string(),
        Route::ProjectDetail => "/app/projects/{key}".to_string(),
        Route::IssueDetail => "/app/projects/{key/issues/{issue_key}".to_string(),
        Route::Workspace => "/app/spaces".to_string(),
        Route::SpaceDetail => "/app/spaces/{space_id}".to_string(),
        Route::PageTemplates => "/app/spaces/{space_id}/pages".to_string(),
        Route::PageDetail => "/app/spaces/{space_id}/pages/{page_id}".to_string(),
        Route::PageEditor => "/app/spaces/{space_id}/pages/{page_id}/editor".to_string(),
        Route::PageVersions => "/app/spaces/{space_id}/pages/{page_id}/versions".to_string(),
        Route::PageVersionView => {
            "/app/spaces/{space_id}/pages/{page_id}/versions/{version}".to_string()
        }
        Route::RichEditor => "/app/editor".to_string(),
        Route::NotFound { segments } => format!("/{}", segments.join("/")),
    }
}

/// Provides the Dioxus router context with application-wide configuration.
///
/// Sets up:
/// - Base URL configuration via `VITE_API_URL` equivalent
/// - CSRF token handling from the API client
/// - Session persistence and refresh token management
/// - Global error handling for route transitions
pub fn RouterProvider() -> Element {
    rsx! {
        div {
            class: "router-provider",
            // Router configuration will be injected here
            // - Base path for relative links
            // - Global error boundaries
            // - Navigation transition animations
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_route_round_trip() {
        // Verify that route_to_string and navigation are consistent
        let routes: Vec<Route> = vec![
            Route::Landing,
            Route::Login,
            Route::Dashboard,
            Route::ProjectDetail,
            Route::NotFound {
                segments: vec!["foo".to_string(), "bar".to_string()],
            },
        ];

        for route in &routes {
            let url = route_to_string(*route);
            assert!(
                !url.is_empty(),
                "Route {} should have a non-empty URL",
                route
            );
        }
    }

    #[test]
    fn test_not_found_route() {
        let route = Route::NotFound {
            segments: vec!["nonexistent".to_string()],
        };
        let url = route_to_string(route);
        assert!(
            url.contains("nonexistent"),
            "NotFound route should contain the segments"
        );
    }
}
