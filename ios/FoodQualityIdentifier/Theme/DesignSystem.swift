import SwiftUI
import UIKit

enum BotanicalColor {
    static let canvas = Color(UIColor { traits in
        traits.userInterfaceStyle == .dark
            ? UIColor(red: 0x0B / 255.0, green: 0x11 / 255.0, blue: 0x0E / 255.0, alpha: 1.0)
            : UIColor(red: 0xFA / 255.0, green: 0xF8 / 255.0, blue: 0xF4 / 255.0, alpha: 1.0)
    })

    static let surface = Color(UIColor { traits in
        traits.userInterfaceStyle == .dark
            ? UIColor(red: 0x12 / 255.0, green: 0x1B / 255.0, blue: 0x16 / 255.0, alpha: 1.0)
            : UIColor(red: 0xFF / 255.0, green: 0xFF / 255.0, blue: 0xFF / 255.0, alpha: 1.0)
    })

    static let subtle = Color(UIColor { traits in
        traits.userInterfaceStyle == .dark
            ? UIColor(red: 0x1A / 255.0, green: 0x26 / 255.0, blue: 0x20 / 255.0, alpha: 1.0)
            : UIColor(red: 0xEE / 255.0, green: 0xF3 / 255.0, blue: 0xEE / 255.0, alpha: 1.0)
    })

    static let primary = Color(UIColor { traits in
        traits.userInterfaceStyle == .dark
            ? UIColor(red: 0x34 / 255.0, green: 0xD3 / 255.0, blue: 0x99 / 255.0, alpha: 1.0)
            : UIColor(red: 0x12 / 255.0, green: 0x38 / 255.0, blue: 0x2A / 255.0, alpha: 1.0)
    })

    static let onPrimary = Color(UIColor { traits in
        traits.userInterfaceStyle == .dark
            ? UIColor(red: 0x0B / 255.0, green: 0x11 / 255.0, blue: 0x0E / 255.0, alpha: 1.0)
            : UIColor.white
    })

    static let secondarySage = Color(UIColor { traits in
        traits.userInterfaceStyle == .dark
            ? UIColor(red: 0x6E / 255.0, green: 0xE7 / 255.0, blue: 0xB7 / 255.0, alpha: 1.0)
            : UIColor(red: 0x15 / 255.0, green: 0x80 / 255.0, blue: 0x3D / 255.0, alpha: 1.0)
    })

    static let ink = Color(UIColor { traits in
        traits.userInterfaceStyle == .dark
            ? UIColor(red: 0xF2 / 255.0, green: 0xF5 / 255.0, blue: 0xF2 / 255.0, alpha: 1.0)
            : UIColor(red: 0x1B / 255.0, green: 0x1E / 255.0, blue: 0x1C / 255.0, alpha: 1.0)
    })

    static let muted = Color(UIColor { traits in
        traits.userInterfaceStyle == .dark
            ? UIColor(red: 0x9C / 255.0, green: 0xAE / 255.0, blue: 0x9E / 255.0, alpha: 1.0)
            : UIColor(red: 0x56 / 255.0, green: 0x5E / 255.0, blue: 0x59 / 255.0, alpha: 1.0)
    })

    static let border = Color(UIColor { traits in
        traits.userInterfaceStyle == .dark
            ? UIColor(red: 0x26 / 255.0, green: 0x35 / 255.0, blue: 0x2D / 255.0, alpha: 1.0)
            : UIColor(red: 0xE3 / 255.0, green: 0xE6 / 255.0, blue: 0xDF / 255.0, alpha: 1.0)
    })

    static let warning = Color(UIColor { traits in
        traits.userInterfaceStyle == .dark
            ? UIColor(red: 0xFB / 255.0, green: 0xBF / 255.0, blue: 0x24 / 255.0, alpha: 1.0)
            : UIColor(red: 0xB4 / 255.0, green: 0x53 / 255.0, blue: 0x09 / 255.0, alpha: 1.0)
    })

    static let danger = Color(UIColor { traits in
        traits.userInterfaceStyle == .dark
            ? UIColor(red: 0xF8 / 255.0, green: 0x71 / 255.0, blue: 0x71 / 255.0, alpha: 1.0)
            : UIColor(red: 0xB9 / 255.0, green: 0x1C / 255.0, blue: 0x1C / 255.0, alpha: 1.0)
    })
}

struct FqiCard<Content: View>: View {
    var subtle: Bool = false
    var padding: CGFloat = 16
    @ViewBuilder var content: () -> Content

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            content()
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(padding)
        .background(subtle ? BotanicalColor.subtle : BotanicalColor.surface)
        .clipShape(RoundedRectangle(cornerRadius: 16))
        .overlay(
            RoundedRectangle(cornerRadius: 16)
                .stroke(BotanicalColor.border, lineWidth: 1)
        )
        .shadow(color: subtle ? .clear : Color.black.opacity(0.03), radius: 4, x: 0, y: 1)
    }
}

struct FqiMetricTile: View {
    let label: String
    let value: String
    var caption: String? = nil
    var accent: Color = BotanicalColor.primary

    var body: some View {
        FqiCard(padding: 14) {
            Text(label.uppercased())
                .font(.system(size: 10, weight: .semibold, design: .monospaced))
                .tracking(0.6)
                .foregroundStyle(BotanicalColor.muted)

            Text(value)
                .font(.system(size: 24, weight: .semibold, design: .serif))
                .foregroundStyle(accent)

            if let caption, !caption.isEmpty {
                Text(caption)
                    .font(.caption)
                    .foregroundStyle(BotanicalColor.muted)
            }
        }
    }
}

struct FqiSectionHeader: View {
    let eyebrow: String
    let title: String
    var subtitle: String? = nil

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(eyebrow.uppercased())
                .font(.system(size: 11, weight: .semibold, design: .monospaced))
                .tracking(0.7)
                .foregroundStyle(BotanicalColor.primary)

            Text(title)
                .font(.system(size: 22, weight: .semibold, design: .serif))
                .foregroundStyle(BotanicalColor.ink)

            if let subtitle, !subtitle.isEmpty {
                Text(subtitle)
                    .font(.subheadline)
                    .foregroundStyle(BotanicalColor.muted)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}
