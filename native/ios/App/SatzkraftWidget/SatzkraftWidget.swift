import SwiftUI
import WidgetKit

private struct TrainingEntry: TimelineEntry {
    let date: Date
}

private struct TrainingProvider: TimelineProvider {
    func placeholder(in context: Context) -> TrainingEntry {
        TrainingEntry(date: .now)
    }

    func getSnapshot(in context: Context, completion: @escaping (TrainingEntry) -> Void) {
        completion(TrainingEntry(date: .now))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<TrainingEntry>) -> Void) {
        // This shortcut intentionally has no access to personal training data.
        completion(Timeline(entries: [TrainingEntry(date: .now)], policy: .never))
    }
}

private struct TrainingShortcutView: View {
    @Environment(\.colorScheme) private var colorScheme

    private var accent: Color {
        colorScheme == .dark
            ? Color(red: 55 / 255, green: 224 / 255, blue: 162 / 255)
            : Color(red: 8 / 255, green: 122 / 255, blue: 82 / 255)
    }

    private var content: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                Text("SATZKRAFT")
                    .font(.caption2.weight(.bold))
                    .foregroundStyle(.secondary)
                Spacer(minLength: 0)
                Image(systemName: "arrow.up.right")
                    .font(.caption.weight(.semibold))
                    .foregroundStyle(.secondary)
                    .accessibilityHidden(true)
            }
            Spacer(minLength: 4)
            Image(systemName: "play.circle.fill")
                .font(.largeTitle)
                .foregroundStyle(accent)
                .accessibilityHidden(true)
            Text("Training öffnen")
                .font(.headline)
                .foregroundStyle(.primary)
                .fixedSize(horizontal: false, vertical: true)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Satzkraft: Training öffnen")
        .accessibilityHint("Öffnet deine Trainingsansicht in der App.")
        .widgetURL(URL(string: "satzkraft://training"))
    }

    var body: some View {
        if #available(iOS 17.0, *) {
            content.containerBackground(.background, for: .widget)
        } else {
            content.padding().background(.background)
        }
    }
}

@main
struct SatzkraftWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "SatzkraftTrainingShortcut", provider: TrainingProvider()) { _ in
            TrainingShortcutView()
        }
        .configurationDisplayName("Training öffnen")
        .description("Öffnet Satzkraft direkt in deiner Trainingsansicht.")
        .supportedFamilies([.systemSmall])
    }
}

@available(iOS 17.0, *)
#Preview(as: .systemSmall) {
    SatzkraftWidget()
} timeline: {
    TrainingEntry(date: .now)
}
