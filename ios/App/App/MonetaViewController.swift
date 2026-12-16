import UIKit
import Capacitor

/// Uygulamaya özel yerel eklentileri (widget köprüsü, fiş okuma) kaydeden köprü ekranı.
class MonetaViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(WidgetBridgePlugin())
        bridge?.registerPluginInstance(ReceiptOCRPlugin())
        // Sayfa yukarı/aşağı kaydırılırken kenarda esneyip arka planın oynamasını engelle
        webView?.scrollView.bounces = false
        webView?.scrollView.alwaysBounceVertical = false
    }
}
