import SwiftUI
#if canImport(FirebaseCore)
import FirebaseCore
#endif

@main
struct FoodQualityIdentifierApp: App {
    @StateObject private var authService = AuthService()
    @StateObject private var pantryStore = PantryStore()

    init() {
        #if canImport(FirebaseCore)
        if Bundle.main.path(forResource: "GoogleService-Info", ofType: "plist") != nil,
           FirebaseApp.app() == nil {
            FirebaseApp.configure()
        }
        #endif
    }

    var body: some Scene {
        WindowGroup {
            ContentView()
                .environmentObject(authService)
                .environmentObject(pantryStore)
                .preferredColorScheme(pantryStore.resolvedColorScheme)
                .tint(BotanicalColor.primary)
                .onChange(of: authService.uid) { _, newUid in
                    if authService.isEmailVerified {
                        pantryStore.startSync(uid: newUid)
                    } else {
                        pantryStore.startSync(uid: nil)
                    }
                }
        }
    }
}
