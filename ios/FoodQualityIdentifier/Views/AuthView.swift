import SwiftUI

struct AuthView: View {
    @EnvironmentObject private var authService: AuthService
    @State private var isRegisterMode = false
    @State private var displayName = ""
    @State private var email = ""
    @State private var password = ""

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 18) {
                    FqiSectionHeader(
                        eyebrow: "Food Quality Identifier",
                        title: isRegisterMode ? "Create Verification Account" : "Sign In to Cloud Sync",
                        subtitle: "Verified accounts sync your pantry & scan archive across iOS, Android, and Web while unlocking server-side AI food screening."
                    )

                    FqiCard(padding: 18) {
                        VStack(spacing: 12) {
                            if isRegisterMode {
                                TextField("Full Name", text: $displayName)
                                    .textContentType(.name)
                                    .padding(12)
                                    .background(BotanicalColor.subtle)
                                    .clipShape(RoundedRectangle(cornerRadius: 10))
                            }

                            TextField("Email Address", text: $email)
                                .textInputAutocapitalization(.never)
                                .keyboardType(.emailAddress)
                                .textContentType(.emailAddress)
                                .padding(12)
                                .background(BotanicalColor.subtle)
                                .clipShape(RoundedRectangle(cornerRadius: 10))

                            SecureField("Password", text: $password)
                                .textContentType(.password)
                                .padding(12)
                                .background(BotanicalColor.subtle)
                                .clipShape(RoundedRectangle(cornerRadius: 10))

                            if let err = authService.errorMessage, !err.isEmpty {
                                Text(err)
                                    .font(.footnote)
                                    .foregroundStyle(BotanicalColor.danger)
                                    .frame(maxWidth: .infinity, alignment: .leading)
                            }

                            Button {
                                Task {
                                    if isRegisterMode {
                                        await authService.register(name: displayName, email: email, password: password)
                                    } else {
                                        await authService.signIn(email: email, password: password)
                                    }
                                }
                            } label: {
                                if authService.isLoading {
                                    ProgressView()
                                        .tint(BotanicalColor.onPrimary)
                                        .frame(maxWidth: .infinity)
                                        .padding(.vertical, 6)
                                } else {
                                    Text(isRegisterMode ? "Create Account & Verify Email" : "Sign In")
                                        .fontWeight(.semibold)
                                        .frame(maxWidth: .infinity)
                                        .padding(.vertical, 6)
                                }
                            }
                            .buttonStyle(.borderedProminent)
                            .disabled(authService.isLoading || email.isEmpty || password.count < 6)

                            if authService.uid != nil && !authService.isEmailVerified {
                                Button("I Verified My Email — Reload Status") {
                                    Task { await authService.reloadVerification() }
                                }
                                .buttonStyle(.bordered)
                                .frame(maxWidth: .infinity)
                            }

                            HStack {
                                Button(isRegisterMode ? "Sign In Instead" : "Create Account") {
                                    isRegisterMode.toggle()
                                }
                                .font(.footnote.weight(.medium))

                                Spacer()

                                if !isRegisterMode {
                                    Button("Forgot Password?") {
                                        Task { await authService.sendPasswordReset(email: email) }
                                    }
                                    .font(.footnote)
                                    .foregroundStyle(BotanicalColor.muted)
                                }
                            }
                        }
                    }

                    Button("Continue Offline / Guest Mode") {
                        authService.enableGuestMode()
                    }
                    .buttonStyle(.bordered)
                    .frame(maxWidth: .infinity)
                }
                .padding()
            }
            .background(BotanicalColor.canvas.ignoresSafeArea())
            .navigationTitle("Account")
            .navigationBarTitleDisplayMode(.inline)
        }
    }
}
