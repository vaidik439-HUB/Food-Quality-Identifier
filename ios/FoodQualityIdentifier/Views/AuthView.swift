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
                    Text("FOOD QUALITY IDENTIFIER")
                        .font(.caption.bold())
                        .foregroundStyle(Color.accentColor)

                    Text(isRegisterMode ? "Create Verification Account" : "Sign In to Cloud Sync")
                        .font(.title2.bold())

                    Text("Authenticated accounts sync your pantry & scan history across iOS, Android, and Web while unlocking server-side AI food screening.")
                        .font(.subheadline)
                        .foregroundStyle(.secondary)

                    VStack(spacing: 12) {
                        if isRegisterMode {
                            TextField("Full Name", text: $displayName)
                                .textFieldStyle(.roundedBorder)
                                .textContentType(.name)
                        }

                        TextField("Email Address", text: $email)
                            .textFieldStyle(.roundedBorder)
                            .textInputAutocapitalization(.never)
                            .keyboardType(.emailAddress)
                            .textContentType(.emailAddress)

                        SecureField("Password", text: $password)
                            .textFieldStyle(.roundedBorder)
                            .textContentType(.password)

                        if let err = authService.errorMessage, !err.isEmpty {
                            Text(err)
                                .font(.footnote)
                                .foregroundStyle(.red)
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
                                    .frame(maxWidth: .infinity)
                            } else {
                                Text(isRegisterMode ? "Create Account & Send Verification" : "Sign In")
                                    .frame(maxWidth: .infinity)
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

                        Button(isRegisterMode ? "Already have an account? Sign In" : "Need an account? Register") {
                            isRegisterMode.toggle()
                        }
                        .font(.footnote)
                    }
                    .padding()
                    .background(Color(.secondarySystemBackground))
                    .clipShape(RoundedRectangle(cornerRadius: 12))

                    Button("Continue Offline / Guest Mode") {
                        authService.enableGuestMode()
                    }
                    .buttonStyle(.bordered)
                    .frame(maxWidth: .infinity)
                }
                .padding()
            }
            .navigationTitle("Account")
            .navigationBarTitleDisplayMode(.inline)
        }
    }
}
