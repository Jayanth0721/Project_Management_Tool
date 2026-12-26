use dioxus::prelude::;

/// The status chart widget component.
///
/// Mirrors the functionality of `frontend/src/components/StatusChart.tsx`:
/// - Issue status distribution visualization
/// - Workflow bottleneck identification
#[component]
fn StatusChart() -> Element {
    let mut status_data = use_signal(vec![
        ("To Do", 15, "#5b69c8"),
        ("In Progress", 8, "#f5a623"),
        ("Review", 5, "#38bdf8"),
        ("Done", 23, "#28c840"),
    ]);

    rsx! {
        div {
            class: "status-chart",
            role: "region",
            aria_label: "Issue status distribution",

            header {
                class: "widget-header",
                h3 { class: "widget-title", "Status Distribution" }
            }

            content {
                class: "widget-content",

                // Status bars with color coding
                div {
                    class: "status-bars",
                    {status_data.read().iter().map|(name, count, color)| {
                        rsx! {
                            div {
                                class: "status-bar",
                                style: "background-color: {color}; width: {count * 10}%;",
                                aria_label: "{name}: {count} issues",
                                div { class: "bar-label", "{name}" }
                                div { class: "bar-count", "{count}" }
                            }
                        }) }
                }

                // Summary
                div {
                    class: "summary",
                    total: "Total Issues: {status_data.read().iter().map|(_, c, _| c).sum::<usize>()}",
                    active: "Active (To Do + In Progress + Review): {status_data.read().iter().map|(_, c, _| c).take(3).map|c| c}.sum::<usize>()}",
                }
            }
        }
    }
}
