import SwiftUI

enum AppTab: Hashable {
    case home
    case scanner
    case ingredients
    case pantry
    case more
}

enum MoreDestination: Hashable {
    case analytics
    case research
    case history
    case profile
    case settings
    case admin
}

struct ContentView: View {
    @EnvironmentObject private var authService: AuthService
    @State private var selectedTab: AppTab = .home
    @State private var morePath: [MoreDestination] = []
    @State private var showAuthSheet = false

    private var needsInitialAuthChoice: Bool {
        authService.uid == nil && !authService.isGuestMode
    }

    private func openMoreDestination(_ destination: MoreDestination) {
        selectedTab = .more
        morePath = [destination]
    }

    var body: some View {
        if needsInitialAuthChoice {
            AuthView()
        } else {
            TabView(selection: $selectedTab) {
                HomeDashboardView(
                    onSelectTab: { selectedTab = $0 },
                    onNavigateMore: openMoreDestination,
                    onOpenAuth: { showAuthSheet = true }
                )
                .tabItem { Label("Home", systemImage: "house") }
                .tag(AppTab.home)

                ScannerView(onSavedToPantry: { selectedTab = .pantry })
                    .tabItem { Label("Scan", systemImage: "viewfinder") }
                    .tag(AppTab.scanner)

                IngredientLabView()
                    .tabItem { Label("Lab", systemImage: "flask") }
                    .tag(AppTab.ingredients)

                PantryView(
                    onOpenHistory: { openMoreDestination(.history) },
                    onOpenAuth: { showAuthSheet = true }
                )
                .tabItem { Label("Pantry", systemImage: "tray.full") }
                .tag(AppTab.pantry)

                MoreHubView(
                    navigationPath: $morePath,
                    onOpenAuth: { showAuthSheet = true }
                )
                .tabItem { Label("More", systemImage: "square.grid.2x2") }
                .tag(AppTab.more)
            }
            .tint(BotanicalColor.primary)
            .sheet(isPresented: $showAuthSheet) {
                AuthView()
            }
        }
    }
}
