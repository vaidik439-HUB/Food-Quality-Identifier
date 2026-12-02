import Foundation
#if canImport(FirebaseAuth)
import FirebaseAuth
#endif

private let bootstrapAdminEmail = "thakorharesh62613@gmail.com"

@MainActor
final class AuthService: ObservableObject {
    @Published var uid: String?
    @Published var email: String?
    @Published var displayName: String?
    @Published var isEmailVerified: Bool = false
    @Published var isGuestMode: Bool = false
    @Published var isLoading: Bool = false
    @Published var errorMessage: String?
    @Published var profileNotice: String?

    var isAdminUser: Bool {
        guard isEmailVerified, let email else { return false }
        return email.trimmingCharacters(in: .whitespacesAndNewlines).lowercased() == bootstrapAdminEmail
    }

    init() {
        #if canImport(FirebaseAuth)
        Auth.auth().addStateDidChangeListener { [weak self] _, user in
            Task { @MainActor in
                self?.syncFromUser(user)
            }
        }
        #endif
    }

    func enableGuestMode() {
        isGuestMode = true
        errorMessage = nil
    }

    func signIn(email: String, password: String) async {
        isLoading = true
        errorMessage = nil
        defer { isLoading = false }
        #if canImport(FirebaseAuth)
        do {
            let result = try await Auth.auth().signIn(withEmail: email.trimmingCharacters(in: .whitespaces), password: password)
            try? await result.user.reload()
            syncFromUser(Auth.auth().currentUser)
            if let user = Auth.auth().currentUser, !user.isEmailVerified {
                errorMessage = "Please verify your email address before syncing cloud pantry."
            } else {
                isGuestMode = false
            }
        } catch {
            errorMessage = error.localizedDescription
        }
        #else
        errorMessage = "FirebaseAuth Swift Package not linked yet. Continuing in Guest Mode."
        #endif
    }

    func register(name: String, email: String, password: String) async {
        isLoading = true
        errorMessage = nil
        defer { isLoading = false }
        #if canImport(FirebaseAuth)
        do {
            let result = try await Auth.auth().createUser(withEmail: email.trimmingCharacters(in: .whitespaces), password: password)
            let changeReq = result.user.createProfileChangeRequest()
            let trimmedName = name.trimmingCharacters(in: .whitespaces)
            if !trimmedName.isEmpty {
                changeReq.displayName = trimmedName
                try? await changeReq.commitChanges()
            }
            try? await result.user.sendEmailVerification()
            syncFromUser(Auth.auth().currentUser)
            errorMessage = "Verification email sent. Verify your inbox and tap Reload Verification."
        } catch {
            errorMessage = error.localizedDescription
        }
        #else
        errorMessage = "FirebaseAuth Swift Package not linked yet."
        #endif
    }

    func sendPasswordReset(email: String) async {
        let trimmed = email.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty else {
            errorMessage = "Enter your email address first to receive a password reset link."
            return
        }
        isLoading = true
        errorMessage = nil
        defer { isLoading = false }
        #if canImport(FirebaseAuth)
        do {
            try await Auth.auth().sendPasswordReset(withEmail: trimmed)
            errorMessage = "Password reset link sent to \(trimmed)."
        } catch {
            errorMessage = error.localizedDescription
        }
        #else
        errorMessage = "FirebaseAuth Swift Package not linked yet."
        #endif
    }

    func updateDisplayName(_ newName: String) async {
        let trimmed = newName.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty else { return }
        isLoading = true
        profileNotice = nil
        defer { isLoading = false }
        #if canImport(FirebaseAuth)
        guard let user = Auth.auth().currentUser else { return }
        do {
            let req = user.createProfileChangeRequest()
            req.displayName = trimmed
            try await req.commitChanges()
            try? await user.reload()
            syncFromUser(Auth.auth().currentUser)
            profileNotice = "Display name updated."
        } catch {
            profileNotice = error.localizedDescription
        }
        #else
        displayName = trimmed
        profileNotice = "Display name updated locally."
        #endif
    }

    func reloadVerification() async {
        isLoading = true
        errorMessage = nil
        defer { isLoading = false }
        #if canImport(FirebaseAuth)
        do {
            try await Auth.auth().currentUser?.reload()
            syncFromUser(Auth.auth().currentUser)
            if isEmailVerified {
                isGuestMode = false
            } else {
                errorMessage = "Email is still unverified. Check your inbox link."
            }
        } catch {
            errorMessage = error.localizedDescription
        }
        #endif
    }

    func signOut() {
        #if canImport(FirebaseAuth)
        try? Auth.auth().signOut()
        #endif
        uid = nil
        email = nil
        displayName = nil
        isEmailVerified = false
        isGuestMode = false
        profileNotice = nil
    }

    func fetchIdToken() async -> String? {
        #if canImport(FirebaseAuth)
        guard let user = Auth.auth().currentUser else { return nil }
        return try? await user.getIDToken()
        #else
        return nil
        #endif
    }

    #if canImport(FirebaseAuth)
    private func syncFromUser(_ user: User?) {
        uid = user?.uid
        email = user?.email
        displayName = user?.displayName
        isEmailVerified = user?.isEmailVerified ?? false
    }
    #endif
}
