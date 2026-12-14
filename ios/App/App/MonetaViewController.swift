import UIKit
import Capacitor

/// Uygulamaya özel yerel eklentileri (widget köprüsü) kaydeden köprü ekranı.
class MonetaViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(WidgetBridgePlugin())
    }
}
