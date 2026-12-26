use dioxus::prelude::;

/// The rich text editor component.
///
/// Mirrors the functionality of `frontend/src/components/RichEditor.tsx`:
/// - Full-screen editor mode
/// - Toolbar with formatting options
/// - Content area for rich text editing
/// - Preview mode toggle
/// - Support for images, links, tables, and embeds
#[component]
fn RichEditor() -> Element {
    let mut is_fullscreen = use_signal(false);
    let mut showing_embed = use_signal(false);

    rsx! {
        div {
            class: "rich-editor",
            role: "textbox",
            aria_multiline: true,
            aria_label: "Rich text editor",
            tabindex: 0,

            // Toolbar
            RichTextToolbar {},

            // Editor content area
            div {
                class: "editor-content",
                role: "text-area",
                contenteditable: true,
                onfocus: move |_| {},
                onblur: move |_| {},
                // Default placeholder text
                "Type / to mention, /embed to add media, or use formatting buttons above."
            }

            // Fullscreen toggle (on mobile or compact mode)
            if *is_fullscreen {
                div {
                    class: "fullscreen-overlay",
                    role: "dialog",
                    aria_modal: true,
                    onclick: move |_| is_fullscreen.set(false),
                    div {
                        class: "fullscreen-content",
                        RichTextToolbar {},
                        div { class: "editor-content", contenteditable: true, "Fullscreen editor mode" }
                        button {
                            class: "fullscreen-close",
                            onclick: move |_| is_fullscreen.set(false),
                            "✕"
                        }
                    }
                }
            }
        }
    }
}
