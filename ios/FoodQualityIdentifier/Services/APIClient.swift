import Foundation

enum APIClientError: LocalizedError {
    case invalidURL
    case serverError(Int, String)
    case decodingError

    var errorDescription: String? {
        switch self {
        case .invalidURL:
            return "Invalid API base URL configuration."
        case .serverError(let code, let message):
            return message.isEmpty ? "Server returned HTTP \(code)." : message
        case .decodingError:
            return "Unable to decode server response."
        }
    }
}

final class APIClient {
    private let baseURLString: String
    private let session: URLSession

    init(baseURLString: String? = nil) {
        let infoValue = Bundle.main.object(forInfoDictionaryKey: "FQIAPIBaseURL") as? String
        let resolved = (baseURLString ?? infoValue ?? "http://127.0.0.1:3000")
            .trimmingCharacters(in: CharacterSet(charactersIn: "/"))
        self.baseURLString = resolved

        let config = URLSessionConfiguration.default
        config.timeoutIntervalForRequest = 45
        self.session = URLSession(configuration: config)
    }

    func analyzeFood(requestBody: AnalyzeImageRequest, idToken: String?) async throws -> AnalyzeImageResponse {
        guard let url = URL(string: "\(baseURLString)/api/analyze") else {
            throw APIClientError.invalidURL
        }
        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        if let token = idToken, !token.isEmpty {
            request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        }
        request.httpBody = try JSONEncoder().encode(requestBody)

        let (data, response) = try await session.data(for: request)
        let statusCode = (response as? HTTPURLResponse)?.statusCode ?? 500
        let decoded = try? JSONDecoder().decode(AnalyzeImageResponse.self, from: data)
        if !(200...299).contains(statusCode) {
            let msg = decoded?.error ?? (statusCode == 401 || statusCode == 403
                ? "Sign in with a verified Firebase account to use Cloud AI screening."
                : "Food screening request failed (HTTP \(statusCode)).")
            throw APIClientError.serverError(statusCode, msg)
        }
        guard let result = decoded else { throw APIClientError.decodingError }
        return result
    }

    func lookupBarcode(_ barcode: String, idToken: String?) async throws -> BarcodeLookupResponse {
        let encoded = barcode.addingPercentEncoding(withAllowedCharacters: .urlPathAllowed) ?? barcode
        guard let url = URL(string: "\(baseURLString)/api/barcode/\(encoded)") else {
            throw APIClientError.invalidURL
        }
        var request = URLRequest(url: url)
        request.httpMethod = "GET"
        if let token = idToken, !token.isEmpty {
            request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        }

        let (data, response) = try await session.data(for: request)
        let statusCode = (response as? HTTPURLResponse)?.statusCode ?? 500
        let decoded = try? JSONDecoder().decode(BarcodeLookupResponse.self, from: data)
        if !(200...299).contains(statusCode) {
            throw APIClientError.serverError(statusCode, decoded?.error ?? "Barcode lookup failed.")
        }
        guard let result = decoded else { throw APIClientError.decodingError }
        return result
    }

    func fetchAdminHealth(idToken: String?) async throws -> AdminHealthDTO {
        try await getJSON(path: "/api/admin/health", idToken: idToken)
    }

    func fetchAdminTelemetry(idToken: String?) async throws -> AdminTelemetryResponse {
        try await getJSON(path: "/api/admin/telemetry", idToken: idToken)
    }

    func fetchAdminSecurityEvents(idToken: String?) async throws -> AdminSecurityEventsResponse {
        try await getJSON(path: "/api/admin/security-events", idToken: idToken)
    }

    private func getJSON<T: Decodable>(path: String, idToken: String?) async throws -> T {
        guard let url = URL(string: "\(baseURLString)\(path)") else {
            throw APIClientError.invalidURL
        }
        var request = URLRequest(url: url)
        request.httpMethod = "GET"
        if let token = idToken, !token.isEmpty {
            request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        }
        let (data, response) = try await session.data(for: request)
        let statusCode = (response as? HTTPURLResponse)?.statusCode ?? 500
        if !(200...299).contains(statusCode) {
            throw APIClientError.serverError(statusCode, "Admin authorization or server error (HTTP \(statusCode)).")
        }
        guard let decoded = try? JSONDecoder().decode(T.self, from: data) else {
            throw APIClientError.decodingError
        }
        return decoded
    }
}
