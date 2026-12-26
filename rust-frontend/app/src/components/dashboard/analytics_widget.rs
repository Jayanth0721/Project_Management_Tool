use dioxus::prelude::;

/// The analytics widget component.
///
/// Mirrors the functionality of `frontend/src/components/AnalyticsWidget.tsx`:
/// - Issue distribution chart by status
/// - Team activity timeline
/// - Project health metrics
#[component]
fn AnalyticsWidget() -> Element {
    let mut show_advanced = use_signal(false);

    rsx! {
        div {
            class: "analytics-widget",
            role: "region",
            aria_label: "Analytics",

            header {
                class: "widget-header",
                h3 { class: "widget-title", "Analytics" }
                button {
                    class: "widget-toggle",
                    onclick: move |_| show_advanced.toggle(),
                    "{if *show_advanced { "Less" } else { "More" }}"
                }
            }

            content {
                class: "widget-content",

                // Issue distribution by status donut chart placeholder
                div {
                    class: "chart donut",
                    aria_label: "Issue distribution by status",
                    "Issue Distribution"
                }

                // Team activity timeline
                div {
                    class: "timeline",
                    aria_label: "Team activity timeline",
                    h4 { "Recent Activity" }
                    div {
                        class: "timeline-item",
                        div { class: "timeline-dot" }
                        div { class: "timeline-content", "Yesterday" }
                        p { "User added new project" }
                    }
                    div {
                        class: "timeline-item",
                        div { class: "timeline-dot" }
                        div { class: "timeline-content", "2 days ago" }
                        p { "Issue status updated" }
                    }
                }

                // Project health metrics
                if *show_advanced {
                    div {
                        class: "health-metrics",
                        h4 { "Project Health" }
                        div {
                            class: "metric-row",
                            div { class: "metric-label", "Active Projects" }
                            div { class: "metric-value", "12" }
                            div { class: "metric-trend positive", "↑ 5%" }
                        }
                        div {
                            class: "metric-row",
                            div { class: "metric-label", "Open Issues" }
                            div { class: "metric-value", "47" }
                            div { class: "metric-trend negative", "↓ 3%" }
                        }
                        div {
                            class: "metric-row",
                            div { class: "metric-label", "Sprint On Track" }
                            div { class: "metric-value", "85%" }
                            div { class: "metric-trend positive", "↑ 10%" }
                        }
                    }
                }
            }
        }
    }
}
