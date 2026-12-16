import Foundation
import UIKit
import Vision
import Capacitor

/// Fiş / fatura fotoğrafındaki yazıları cihaz üzerinde (Apple Vision) okur.
/// Fotoğraf hiçbir sunucuya gönderilmez. JS: ReceiptOCR.recognize({ image: <base64 jpeg> })
/// → { items: [{ text, x, y, w, h }] } (koordinatlar 0–1, y yukarıdan aşağı).
@objc(ReceiptOCRPlugin)
public class ReceiptOCRPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "ReceiptOCRPlugin"
    public let jsName = "ReceiptOCR"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "recognize", returnType: CAPPluginReturnPromise)
    ]

    @objc func recognize(_ call: CAPPluginCall) {
        guard let b64 = call.getString("image"),
              let data = Data(base64Encoded: b64, options: .ignoreUnknownCharacters),
              let image = UIImage(data: data),
              let cg = image.cgImage else {
            call.reject("Fotoğraf okunamadı")
            return
        }
        let request = VNRecognizeTextRequest { req, err in
            if let err = err {
                call.reject("Yazı tanınamadı: \(err.localizedDescription)")
                return
            }
            let obs = (req.results as? [VNRecognizedTextObservation]) ?? []
            let items: [[String: Any]] = obs.compactMap { o in
                guard let top = o.topCandidates(1).first else { return nil }
                let b = o.boundingBox
                return ["text": top.string, "x": b.minX, "y": 1 - b.maxY, "w": b.width, "h": b.height]
            }
            call.resolve(["items": items])
        }
        request.recognitionLevel = .accurate
        request.usesLanguageCorrection = true
        if let supported = try? request.supportedRecognitionLanguages() {
            let wanted = ["tr-TR", "en-US"].filter { supported.contains($0) }
            if !wanted.isEmpty { request.recognitionLanguages = wanted }
        }
        let orientation = CGImagePropertyOrientation(image.imageOrientation)
        DispatchQueue.global(qos: .userInitiated).async {
            do {
                try VNImageRequestHandler(cgImage: cg, orientation: orientation, options: [:]).perform([request])
            } catch {
                call.reject("Yazı tanınamadı: \(error.localizedDescription)")
            }
        }
    }
}

extension CGImagePropertyOrientation {
    init(_ o: UIImage.Orientation) {
        switch o {
        case .up: self = .up
        case .down: self = .down
        case .left: self = .left
        case .right: self = .right
        case .upMirrored: self = .upMirrored
        case .downMirrored: self = .downMirrored
        case .leftMirrored: self = .leftMirrored
        case .rightMirrored: self = .rightMirrored
        @unknown default: self = .up
        }
    }
}
