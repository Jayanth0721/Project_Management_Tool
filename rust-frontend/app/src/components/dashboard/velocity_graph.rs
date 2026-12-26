use dioxus::prelude::;

/// The velocity graph widget component.
///
/// Mirrors the functionality of `frontend/src/components/VelocityGraph.tsx`:
/// - Sprint velocity chart over time
/// - Points completed per sprint
/// - Forecast and trend indicators
#[component]
fn VelocityGraph() -> Element {
    let mut sprints = use_signal(vec![
        ("Sprint 1", 20),
        ("Sprint 2", 18),
        ("Sprint 3", 22),
        ("Sprint 4", 16),
        ("Sprint 5", 25),
    ]);

    let mut show_forecast = use_signal(false);

    rsx! {
        div {
            class: "velocity-graph",
            role: "region",
            aria_label: "Sprint velocity",

            header {
                class: "widget-header",
                h3 { class: "widget-title", "Sprint Velocity" }
                button {
                    class: "widget-toggle",
                    onclick: move |_| show_forecast.toggle(),
                    "{if *show_forecast { "Hide Forecast" } else { "Show Forecast" }}"
                }
            }

            content {
                class: "widget-content",

                // Chart area
                div {
                    class: "chart-area",
                    aria_label: "Velocity chart",

                    // Axis labels
                    div {
                        class: "axis axis-y",
                        "25"
                    }
                    div {
                        class: "axis axis-y",
                        "20"
                    }
                    div {
                        class: "axis axis-y",
                        "15"
                    }
                    div {
                        class: "axis axis-y",
                        "10"
                    }
                    div {
                        class: "axis axis-x",
                        "S1 S2 S3 S4 S5"
                    }

                    // Velocity bars
                    div {
                        class: "bars",
                        {sprints.read().iter().map|(name, points)| {
                            rsx! {
                                div {
                                    class: "bar",
                                    class: "bar-active",
                                    style: "height: {points * 4}px;",
                                    aria_label: "{name}: {points} points",
                                    div { class: "bar-label", "{name}" }
                                    div { class: "bar-value", "{points} pts" }
                                }
                            }
                        }) }
                    }

                    // Forecast toggle
                    if *show_forecast {
                        div {
                            class: "forecast-line",
                            "Forecast: 20 pts avg"
                        }
                    }
                }

                // Summary stats
                div {
                    class: "summary-stats",
                    div {
                        class: "stat",
                        div { class: "stat-value", "21.6" }
                        div { class: "stat-label", "Avg/ Sprint" }
                    }
                    div {
                        class: "stat",
                        div { class: "stat-value", "5" }
                        div { class: "stat-label", "Sprints" }
                    }
                    div {
                        class: "stat",
                        div { class: "stat-value", "120" }
                        div { class: "stat-label", "Total Points" }
                    }
                }
            }
        }
    }
}
