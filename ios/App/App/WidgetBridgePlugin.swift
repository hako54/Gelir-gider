import Foundation
import Capacitor
import WidgetKit

/// Web tarafının (www/js/app.js → syncWidget) hazırladığı özet metni App Group'a yazar
/// ve ana ekran widget'ını yeniler.
@objc(WidgetBridgePlugin)
public class WidgetBridgePlugin: CAPPlugin, CAPBridgedPlugin {
    public static let appGroup = "group.com.kasadefteri.com"
    public static let key = "widget.summary"

    public let identifier = "WidgetBridgePlugin"
    public let jsName = "WidgetBridge"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "update", returnType: CAPPluginReturnPromise)
    ]

    @objc func update(_ call: CAPPluginCall) {
        guard let json = call.getString("json") else {
            call.reject("json eksik")
            return
        }
        guard let defaults = UserDefaults(suiteName: WidgetBridgePlugin.appGroup) else {
            call.reject("App Group açılamadı")
            return
        }
        defaults.set(json, forKey: WidgetBridgePlugin.key)
        WidgetCenter.shared.reloadAllTimelines()
        call.resolve()
    }
}
