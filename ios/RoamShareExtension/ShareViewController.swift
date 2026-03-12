import UIKit
import Social
import MobileCoreServices
import UniformTypeIdentifiers

class ShareViewController: UIViewController {

  private let apiBase: String = {
    // Read from Info.plist so it can be configured at build time
    Bundle.main.object(forInfoDictionaryKey: "ROAM_API_BASE_URL") as? String
      ?? "https://api.roam.app"
  }()

  override func viewDidAppear(_ animated: Bool) {
    super.viewDidAppear(animated)
    extractURL { [weak self] url in
      guard let self, let url else {
        self?.done()
        return
      }
      self.submitReel(url: url)
    }
  }

  // MARK: - URL extraction

  private func extractURL(completion: @escaping (String?) -> Void) {
    guard let items = (extensionContext?.inputItems as? [NSExtensionItem]) else {
      completion(nil)
      return
    }
    for item in items {
      for provider in item.attachments ?? [] {
        if provider.hasItemConformingToTypeIdentifier(UTType.url.identifier) {
          provider.loadItem(forTypeIdentifier: UTType.url.identifier) { data, _ in
            if let url = data as? URL {
              completion(url.absoluteString)
            } else if let urlString = data as? String {
              completion(urlString)
            } else {
              completion(nil)
            }
          }
          return
        }
      }
    }
    completion(nil)
  }

  // MARK: - API call

  private func submitReel(url: String) {
    guard
      let token = getStoredToken(),
      let endpoint = URL(string: "\(apiBase)/ingest/reel")
    else { done(); return }

    var request = URLRequest(url: endpoint)
    request.httpMethod = "POST"
    request.setValue("application/json", forHTTPHeaderField: "Content-Type")
    request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
    request.httpBody = try? JSONSerialization.data(withJSONObject: ["reel_url": url])

    URLSession.shared.dataTask(with: request) { [weak self] _, _, _ in
      DispatchQueue.main.async { self?.done() }
    }.resume()
  }

  // MARK: - Keychain read (mirrors RoamKeychain)

  private func getStoredToken() -> String? {
    let query: [String: Any] = [
      kSecClass as String: kSecClassGenericPassword,
      kSecAttrService as String: "app.roam.keychain",
      kSecAttrAccount as String: "firebase_token",
      kSecReturnData as String: true,
      kSecMatchLimit as String: kSecMatchLimitOne,
    ]
    var item: CFTypeRef?
    guard SecItemCopyMatching(query as CFDictionary, &item) == errSecSuccess,
          let data = item as? Data
    else { return nil }
    return String(data: data, encoding: .utf8)
  }

  private func done() {
    extensionContext?.completeRequest(returningItems: [], completionHandler: nil)
  }
}
