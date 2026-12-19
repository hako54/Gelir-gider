import Foundation
import LocalAuthentication
import Capacitor

/// Face ID / Touch ID ile uygulama kilidini açar. Doğrulama tamamen cihazda yapılır;
/// yüz ya da parmak izi verisi uygulamaya hiç gelmez.
/// JS: Biometric.check() → { available, type: "face" | "touch" | "none" }
///     Biometric.verify({ reason }) → başarılıysa çözülür, değilse { code: "cancel" | "fail" | "unavailable" } ile reddedilir.
@objc(BiometricPlugin)
public class BiometricPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "BiometricPlugin"
    public let jsName = "Biometric"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "check", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "verify", returnType: CAPPluginReturnPromise)
    ]

    @objc func check(_ call: CAPPluginCall) {
        let ctx = LAContext()
        var err: NSError?
        let ok = ctx.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: &err)
        var type = "none"
        switch ctx.biometryType {
        case .faceID: type = "face"
        case .touchID: type = "touch"
        default: type = "none"
        }
        call.resolve(["available": ok && type != "none", "type": type])
    }

    @objc func verify(_ call: CAPPluginCall) {
        let ctx = LAContext()
        ctx.localizedFallbackTitle = ""
        let reason = call.getString("reason") ?? "Moneta"
        var err: NSError?
        guard ctx.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: &err) else {
            call.reject("Biyometrik doğrulama kullanılamıyor", "unavailable")
            return
        }
        ctx.evaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, localizedReason: reason) { success, error in
            DispatchQueue.main.async {
                if success { call.resolve(["ok": true]); return }
                let code = (error as? LAError)?.code
                let cancelled = code == .userCancel || code == .appCancel || code == .systemCancel || code == .userFallback
                call.reject(error?.localizedDescription ?? "Doğrulanamadı", cancelled ? "cancel" : "fail")
            }
        }
    }
}
