import WidgetKit
import SwiftUI

// Uygulamanın App Group'a yazdığı hazır metinler (www/js/app.js → widgetPayload).
// Tutarlar uygulamadaki gizleme ayarına göre zaten yıldızlanmış gelir.
struct Summary: Codable {
    struct Late: Codable { let text: String; let amt: String }
    struct Item: Codable { let name: String; let when: String; let amt: String; let inc: Bool; let late: Bool }
    let month: String
    let net: String
    let neg: Bool
    let inc: String
    let exp: String
    let late: Late?
    let next: [Item]
    // v2: başlık ("Bu ay kalan" ya da "Bu ay ödenecek") ve tonu (pos/neg/due)
    var headLabel: String? = nil
    var head: String? = nil
    var tone: String? = nil

    static let appGroup = "group.com.kasadefteri.com"
    static let key = "widget.summary"

    static func load() -> Summary? {
        guard let json = UserDefaults(suiteName: appGroup)?.string(forKey: key),
              let data = json.data(using: .utf8) else { return nil }
        return try? JSONDecoder().decode(Summary.self, from: data)
    }

    static let sample = Summary(
        month: "Aralık 2026", net: "+₺12.450", neg: false, inc: "₺68.000", exp: "₺55.550",
        late: Late(text: "Gecikme: 2 ödeme", amt: "₺24.713"),
        next: [
            Item(name: "Kredi kartı", when: "3 gün gecikti", amt: "₺11.020", inc: false, late: true),
            Item(name: "Aidat", when: "bugün", amt: "₺2.500", inc: false, late: false),
            Item(name: "Maaş", when: "1 Oca", amt: "₺68.000", inc: true, late: false),
        ])
}

struct Entry: TimelineEntry {
    let date: Date
    let summary: Summary?
}

struct Provider: TimelineProvider {
    func placeholder(in context: Context) -> Entry { Entry(date: Date(), summary: .sample) }
    func getSnapshot(in context: Context, completion: @escaping (Entry) -> Void) {
        completion(Entry(date: Date(), summary: context.isPreview ? (Summary.load() ?? .sample) : Summary.load()))
    }
    func getTimeline(in context: Context, completion: @escaping (Timeline<Entry>) -> Void) {
        // Uygulama her değişiklikte widget'ı yeniler; ayrıca gece yarısından sonra tekrar okunur.
        let next = Calendar.current.nextDate(after: Date(), matching: DateComponents(hour: 0, minute: 5), matchingPolicy: .nextTime) ?? Date().addingTimeInterval(3600 * 6)
        completion(Timeline(entries: [Entry(date: Date(), summary: Summary.load())], policy: .after(next)))
    }
}

// Uygulamanın açık temasıyla uyumlu renkler
extension Color {
    static let accent = Color(red: 0.10, green: 0.37, blue: 0.82)
    static let incGreen = Color(red: 0.08, green: 0.57, blue: 0.31)
    static let expRed = Color(red: 0.84, green: 0.21, blue: 0.18)
}

struct Brand: View {
    let month: String?
    var body: some View {
        HStack(spacing: 5) {
            Image(systemName: "chart.bar.fill").font(.system(size: 11, weight: .bold)).foregroundStyle(Color.accent)
            Text("Moneta").font(.system(size: 12, weight: .bold)).foregroundStyle(Color.accent)
            if let month { Spacer(minLength: 4); Text(month).font(.system(size: 11)).foregroundStyle(.secondary).lineLimit(1) }
        }
    }
}

struct LateBadge: View {
    let late: Summary.Late
    var compact = false
    var body: some View {
        HStack(spacing: 5) {
            Text("!").font(.system(size: 11, weight: .heavy)).foregroundStyle(.white)
                .frame(width: 16, height: 16).background(Circle().fill(Color.expRed))
            VStack(alignment: .leading, spacing: 0) {
                Text(late.text).font(.system(size: 11, weight: .semibold)).foregroundStyle(Color.expRed).lineLimit(1).minimumScaleFactor(0.8)
                if !compact, !late.amt.isEmpty { Text(late.amt).font(.system(size: 10)).foregroundStyle(Color.expRed.opacity(0.85)).lineLimit(1) }
            }
        }
        .padding(.horizontal, 7).padding(.vertical, 5)
        .background(RoundedRectangle(cornerRadius: 9).fill(Color.expRed.opacity(0.12)))
    }
}

struct Balance: View {
    let s: Summary
    var color: Color {
        switch s.tone ?? (s.neg ? "neg" : "pos") {
        case "neg", "due": return .expRed
        default: return .incGreen
        }
    }
    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(s.headLabel ?? "Bu ay kalan").font(.system(size: 11, weight: .medium)).foregroundStyle(.secondary)
            Text(s.head ?? s.net).font(.system(size: 26, weight: .bold, design: .rounded))
                .foregroundStyle(color)
                .lineLimit(1).minimumScaleFactor(0.5)
        }
    }
}

struct SmallView: View {
    let s: Summary
    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Brand(month: nil)
            Spacer(minLength: 0)
            Balance(s: s)
            Spacer(minLength: 0)
            if let late = s.late {
                LateBadge(late: late, compact: true)
            } else if let n = s.next.first {
                VStack(alignment: .leading, spacing: 1) {
                    Text(n.name).font(.system(size: 11, weight: .semibold)).lineLimit(1)
                    Text("\(n.when) · \(n.amt)").font(.system(size: 10)).foregroundStyle(.secondary).lineLimit(1)
                }
            } else {
                Text("\(L("Gider", "Expense")) \(s.exp)").font(.system(size: 11)).foregroundStyle(.secondary).lineLimit(1)
            }
        }
    }
}

struct Row: View {
    let item: Summary.Item
    var body: some View {
        HStack(alignment: .top, spacing: 6) {
            if item.late {
                Text("!").font(.system(size: 9, weight: .heavy)).foregroundStyle(.white)
                    .frame(width: 13, height: 13).background(Circle().fill(Color.expRed)).padding(.top, 1)
            } else {
                Circle().fill(item.inc ? Color.incGreen : Color.accent).frame(width: 6, height: 6).frame(width: 13, height: 15)
            }
            VStack(alignment: .leading, spacing: 0) {
                Text(item.name).font(.system(size: 12, weight: .semibold)).lineLimit(1).minimumScaleFactor(0.75)
                HStack(spacing: 4) {
                    Text(item.when).foregroundStyle(item.late ? Color.expRed : .secondary).lineLimit(1).minimumScaleFactor(0.8)
                    Spacer(minLength: 2)
                    Text(item.amt).fontWeight(.semibold)
                        .foregroundStyle(item.inc ? Color.incGreen : (item.late ? Color.expRed : .primary))
                        .lineLimit(1).minimumScaleFactor(0.7)
                }.font(.system(size: 11, design: .rounded))
            }
        }
    }
}

struct MediumView: View {
    let s: Summary
    var body: some View {
        HStack(alignment: .top, spacing: 14) {
            VStack(alignment: .leading, spacing: 6) {
                Brand(month: nil)
                Text(s.month).font(.system(size: 11)).foregroundStyle(.secondary)
                Spacer(minLength: 0)
                Balance(s: s)
                Spacer(minLength: 0)
                if let late = s.late { LateBadge(late: late, compact: false) }
                else {
                    HStack(spacing: 8) {
                        Label { Text(s.inc) } icon: { Circle().fill(Color.incGreen).frame(width: 6, height: 6) }
                        Label { Text(s.exp) } icon: { Circle().fill(Color.expRed).frame(width: 6, height: 6) }
                    }.font(.system(size: 10)).foregroundStyle(.secondary).lineLimit(1).minimumScaleFactor(0.7)
                }
            }
            .frame(width: 118, alignment: .leading)
            VStack(alignment: .leading, spacing: 6) {
                Text(L("Sıradaki ödemeler", "Next payments")).font(.system(size: 11, weight: .medium)).foregroundStyle(.secondary)
                if s.next.isEmpty {
                    Spacer(minLength: 0)
                    Text(L("Bekleyen ödeme yok", "No pending payments")).font(.system(size: 12)).foregroundStyle(.secondary)
                    Spacer(minLength: 0)
                } else {
                    ForEach(Array(s.next.prefix(3).enumerated()), id: \.offset) { _, item in Row(item: item) }
                    Spacer(minLength: 0)
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
    }
}

struct EmptyStateView: View {
    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Brand(month: nil)
            Spacer(minLength: 0)
            Text(L("Özeti görmek için Moneta'yı bir kez aç.", "Open Moneta once to see your summary.")).font(.system(size: 12)).foregroundStyle(.secondary)
            Spacer(minLength: 0)
        }
    }
}

struct MonetaWidgetView: View {
    @Environment(\.widgetFamily) var family
    let entry: Entry
    var body: some View {
        Group {
            if let s = entry.summary {
                if family == .systemMedium { MediumView(s: s) } else { SmallView(s: s) }
            } else {
                EmptyStateView()
            }
        }
        .containerBackground(for: .widget) { Color(UIColor.systemBackground) }
    }
}

@main
struct MonetaWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "MonetaWidget", provider: Provider()) { entry in
            MonetaWidgetView(entry: entry)
        }
        .configurationDisplayName("Moneta")
        .description("Bu ay kalan tutar, gecikmeler ve sıradaki ödemeler.")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}

/// Widget'ın kendi sabit yazıları: cihaz dili Türkçe ise Türkçe, değilse İngilizce
/// (diğer metinler uygulamanın seçili dilinde, özet verisiyle birlikte gelir).
func L(_ tr: String, _ en: String) -> String {
    (Locale.preferredLanguages.first ?? "tr").hasPrefix("tr") ? tr : en
}
