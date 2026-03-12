import WidgetKit
import SwiftUI

private let appGroupID = "group.app.roam"
private let userDefaultsKey = "roam_next_plan"

// MARK: - Data model shared with the main app via App Group

struct NextPlan: Codable {
  let title: String
  let when: String?
  let location: String?
}

// MARK: - Timeline provider

struct RoamProvider: TimelineProvider {
  func placeholder(in context: Context) -> RoamEntry {
    RoamEntry(date: Date(), plan: NextPlan(title: "Ramen run 🍜", when: "Saturday 7pm", location: "Centre St"))
  }

  func getSnapshot(in context: Context, completion: @escaping (RoamEntry) -> Void) {
    completion(entry())
  }

  func getTimeline(in context: Context, completion: @escaping (Timeline<RoamEntry>) -> Void) {
    let e = entry()
    completion(Timeline(entries: [e], policy: .after(Date().addingTimeInterval(3600))))
  }

  private func entry() -> RoamEntry {
    let defaults = UserDefaults(suiteName: appGroupID)
    if
      let data = defaults?.data(forKey: userDefaultsKey),
      let plan = try? JSONDecoder().decode(NextPlan.self, from: data)
    {
      return RoamEntry(date: Date(), plan: plan)
    }
    return RoamEntry(date: Date(), plan: nil)
  }
}

struct RoamEntry: TimelineEntry {
  let date: Date
  let plan: NextPlan?
}

// MARK: - Widget view

struct RoamWidgetEntryView: View {
  var entry: RoamProvider.Entry

  var body: some View {
    ZStack {
      LinearGradient(
        colors: [Color(hex: "#1e1b4b"), Color(hex: "#111827")],
        startPoint: .topLeading,
        endPoint: .bottomTrailing
      )
      VStack(alignment: .leading, spacing: 4) {
        Text("🌍 roam")
          .font(.caption2)
          .foregroundColor(Color(hex: "#a78bfa"))
        if let plan = entry.plan {
          Text(plan.title)
            .font(.headline)
            .foregroundColor(.white)
            .lineLimit(2)
          if let when = plan.when {
            Text(when)
              .font(.caption)
              .foregroundColor(Color(hex: "#9ca3af"))
          }
          if let loc = plan.location {
            Text("📍 \(loc)")
              .font(.caption2)
              .foregroundColor(Color(hex: "#9ca3af"))
          }
        } else {
          Text("No upcoming plans")
            .font(.subheadline)
            .foregroundColor(Color(hex: "#6b7280"))
        }
        Spacer()
      }
      .padding()
    }
  }
}

@main
struct RoamWidget: Widget {
  let kind = "RoamWidget"

  var body: some WidgetConfiguration {
    StaticConfiguration(kind: kind, provider: RoamProvider()) { entry in
      RoamWidgetEntryView(entry: entry)
    }
    .configurationDisplayName("Roam — Next Plan")
    .description("See your next upcoming plan at a glance.")
    .supportedFamilies([.systemSmall, .systemMedium])
  }
}

// MARK: - Color extension

extension Color {
  init(hex: String) {
    let hex = hex.trimmingCharacters(in: .init(charactersIn: "#"))
    let rgb = UInt64(hex, radix: 16) ?? 0
    self.init(
      red: Double((rgb >> 16) & 0xff) / 255,
      green: Double((rgb >> 8) & 0xff) / 255,
      blue: Double(rgb & 0xff) / 255
    )
  }
}
