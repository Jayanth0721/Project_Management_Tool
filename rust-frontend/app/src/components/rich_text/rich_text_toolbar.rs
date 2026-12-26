use dioxus::prelude::;

/// The rich text toolbar component.
///
/// Mirrors the functionality of `frontend/src/components/RichTextToolbar.tsx`:
/// - Text formatting buttons (bold, italic, underline, strikethrough)
/// - Text color and background color selectors
/// - Font size dropdown
/// - List type buttons (unordered, ordered)
/// - Alignment buttons
/// - Embed media and link buttons
#[component]
fn RichTextToolbar() -> Element {
    let mut bold = use_signal(false);
    let mut italic = use_signal(false);
    let mut underline = use_signal(false);
    let mut strikethrough = use_signal(false);

    rsx! {
        toolbar {
            class: "rich-text-toolbar",
            role: "toolbar",
            aria_label: "Text formatting toolbar",

            // Text style buttons
            div {
                class: "toolbar-group toolbar-style",
                role: "group",

                button {
                    class: "toolbar-button {if *bold { \"active\" }}",
                    role: "button",
                    tabindex: "0",
                    aria_pressed: *bold,
                    onclick: move |_| bold.toggle(),
                    "B"
                }
                button {
                    class: "toolbar-button {if *italic { \"active\" }}",
                    role: "button",
                    tabindex: "0",
                    aria_pressed: *italic,
                    onclick: move |_| italic.toggle(),
                    "I"
                }
                button {
                    class: "toolbar-button {if *underline { \"active\" }}",
                    role: "button",
                    tabindex: "0",
                    aria_pressed: *underline,
                    onclick: move |_| underline.toggle(),
                    "U"
                }
                button {
                    class: "toolbar-button",
                    role: "button",
                    tabindex: "0",
                    onclick: move |_| strikethrough.set(!*strikethrough),
                    "S"
                }
            }

            // Text color button
            div {
                class: "toolbar-group toolbar-color",
                role: "group",

                button {
                    class: "toolbar-button",
                    role: "button",
                    tabindex: "0",
                    aria_label: "Text color",
                    "A"
                }
            }

            // Font size dropdown
            div {
                class: "toolbar-group toolbar-size",
                role: "group",

                select {
                    class: "toolbar-select",
                    aria_label: "Font size",

                    option { value: "small", "Small" }
                    option { value: "normal", selected: true, "Normal" }
                    option { value: "large", "Large" }
                }
            }

            // List type buttons
            div {
                class: "toolbar-group toolbar-list",
                role: "group",

                button {
                    class: "toolbar-button {if *bold { \"active\" }}",
                    role: "button",
                    tabindex: "0",
                    onclick: move |_| {},
                    "•"
                }
                button {
                    class: "toolbar-button {if *italic { \"active\" }}",
                    role: "button",
                    tabindex: "0",
                    onclick: move |_| {},
                    "1."
                }
            }

            // Alignment buttons
            div {
                class: "toolbar-group toolbar-align",
                role: "group",

                button {
                    class: "toolbar-button",
                    role: "button",
                    tabindex: "0",
                    onclick: move |_| {},
                    "←"
                }
                button {
                    class: "toolbar-button",
                    role: "button",
                    tabindex: "0",
                    onclick: move |_| {},
                    "←←"
                }
                button {
                    class: "toolbar-button",
                    role: "button",
                    tabindex: "0",
                    onclick: move |_| {},
                    "→"
                }
            }

            // Embed media button
            div {
                class: "toolbar-group toolbar-embed",
                role: "group",

                button {
                    class: "toolbar-button",
                    role: "button",
                    tabindex: "0",
                    aria_label: "Insert image",
                    "📎"
                }
            }
        }
    }
}
