import Foundation
import AuthenticationServices
import CryptoKit

@objc(RoamAppleAuth)
class RoamAppleAuth: NSObject, ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding {

  private var resolve: RCTPromiseResolveBlock?
  private var reject: RCTPromiseRejectBlock?
  private var currentNonce: String?

  @objc func signIn(_ resolve: @escaping RCTPromiseResolveBlock, reject: @escaping RCTPromiseRejectBlock) {
    self.resolve = resolve
    self.reject = reject

    let nonce = randomNonceString()
    currentNonce = nonce

    let request = ASAuthorizationAppleIDProvider().createRequest()
    request.requestedScopes = [.fullName, .email]
    request.nonce = sha256(nonce)

    let controller = ASAuthorizationController(authorizationRequests: [request])
    controller.delegate = self
    controller.presentationContextProvider = self
    controller.performRequests()
  }

  func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization authorization: ASAuthorization) {
    guard
      let appleIDCredential = authorization.credential as? ASAuthorizationAppleIDCredential,
      let identityTokenData = appleIDCredential.identityToken,
      let identityToken = String(data: identityTokenData, encoding: .utf8),
      let nonce = currentNonce
    else {
      reject?("APPLE_AUTH_ERROR", "Missing credential data", nil)
      return
    }
    resolve?([
      "identityToken": identityToken,
      "nonce": nonce,
      "email": appleIDCredential.email as Any,
      "fullName": appleIDCredential.fullName?.formatted() as Any,
    ])
    resolve = nil
    reject = nil
  }

  func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
    reject?("APPLE_AUTH_ERROR", error.localizedDescription, error)
    resolve = nil
    reject = nil
  }

  func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
    UIApplication.shared.connectedScenes
      .compactMap { $0 as? UIWindowScene }
      .flatMap { $0.windows }
      .first { $0.isKeyWindow } ?? UIWindow()
  }

  // MARK: - Helpers

  private func randomNonceString(length: Int = 32) -> String {
    var randomBytes = [UInt8](repeating: 0, count: length)
    let errorCode = SecRandomCopyBytes(kSecRandomDefault, randomBytes.count, &randomBytes)
    if errorCode != errSecSuccess { fatalError("Unable to generate nonce") }
    let charset: [Character] = Array("0123456789ABCDEFGHIJKLMNOPQRSTUVXYZabcdefghijklmnopqrstuvwxyz-._")
    return String(randomBytes.map { charset[Int($0) % charset.count] })
  }

  private func sha256(_ input: String) -> String {
    let inputData = Data(input.utf8)
    let hashed = SHA256.hash(data: inputData)
    return hashed.compactMap { String(format: "%02x", $0) }.joined()
  }

  @objc static func requiresMainQueueSetup() -> Bool { true }
}
