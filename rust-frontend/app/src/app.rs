use dioxus::prelude::*;

use crate::route::Route;

#[component]
pub fn App() -> Element {
    rsx! {
        Router::<Route> {}
    }
}

#[component]
pub fn Landing() -> Element {
    rsx! {
        main {
            h1 { "Bloomcraft" }
            p { "A calm, focused workspace for teams." }
            nav {
                Link { to: Route::Login {}, "Sign in" }
                " "
                Link { to: Route::Register {}, "Create an account" }
            }
        }
    }
}

#[component]
pub fn Login() -> Element {
    rsx! {
        main {
            h1 { "Sign in to Bloomcraft" }
            p { "The sign-in form is part of the next migration slice." }
            Link { to: Route::Register {}, "Create an account" }
        }
    }
}

#[component]
pub fn Register() -> Element {
    rsx! {
        main {
            h1 { "Create your Bloomcraft account" }
            p { "The registration form is part of the next migration slice." }
            Link { to: Route::Login {}, "Sign in" }
        }
    }
}

#[component]
pub fn NotFound(segments: Vec<String>) -> Element {
    rsx! {
        main {
            h1 { "Page not found" }
            p { "No page matches /{segments.join(\"/\")}" }
            Link { to: Route::Landing {}, "Return home" }
        }
    }
}

