import SwiftUI

enum AppTab: Hashable {
    case home
    case scanner
    case ingredients
    case research
    case pantry
}

struct ContentView: View {
    @EnvironmentObject private var authService: AuthService
    @State private var selectedTab: AppTab = .home
    @State private var showAuthSheet = false

    private var needsInitialAuthChoice: Bool {
        authService.uid == nil && !authService.isGuestMode
    }

    var body: some View {
        if needsInitialAuthChoice {
            AuthView()
        } else {
            TabView(selection: $selectedTab) {
                HomeDashboardView(
                    onSelectTab: { selectedTab = $0 },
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

                ResearchCentreView()
                    .tabItem { Label("Research", systemImage: "book.closed") }
                    .tag(AppTab.research)

                PantryView(onOpenAuth: { showAuthSheet = true })
                    .tabItem { Label("Pantry", systemImage: "tray.full") }
                    .tag(AppTab.pantry)
            }
            .sheet(isPresented: $showAuthSheet) {
                AuthView()
            }
        }
    }
}
