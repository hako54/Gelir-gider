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
        let base = CGImagePropertyOrientation(image.imageOrientation)
        DispatchQueue.global(qos: .userInitiated).async {
            // Fiş yan ya da ters çekilmiş olabilir: önce hızlı okumayla 4 yönü dene,
            // en çok ve en güvenli yazıyı veren yönde ayrıntılı okuma yap.
            var best = base, bestScore: Float = -1
            for o in ReceiptOCRPlugin.turns(of: base) {
                let obs = (try? ReceiptOCRPlugin.read(cg, o, level: .fast)) ?? []
                let score = obs.reduce(Float(0)) { acc, ob in
                    guard let t = ob.topCandidates(1).first else { return acc }
                    return acc + t.confidence * Float(t.string.count)
                }
                if score > bestScore { bestScore = score; best = o }
            }
            do {
                let obs = try ReceiptOCRPlugin.read(cg, best, level: .accurate)
                let items: [[String: Any]] = obs.compactMap { o in
                    guard let top = o.topCandidates(1).first else { return nil }
                    let b = o.boundingBox
                    return ["text": top.string, "x": b.minX, "y": 1 - b.maxY, "w": b.width, "h": b.height]
                }
                call.resolve(["items": items])
            } catch {
                call.reject("Yazı tanınamadı: \(error.localizedDescription)")
            }
        }
    }

    static func turns(of o: CGImagePropertyOrientation) -> [CGImagePropertyOrientation] {
        // .up → .right → .down → .left (90° adımlarla)
        let ring: [CGImagePropertyOrientation] = [.up, .right, .down, .left]
        let i = ring.firstIndex(of: o) ?? 0
        return (0..<4).map { ring[(i + $0) % 4] }
    }

    static func read(_ cg: CGImage, _ o: CGImagePropertyOrientation, level: VNRequestTextRecognitionLevel) throws -> [VNRecognizedTextObservation] {
        let request = VNRecognizeTextRequest()
        request.recognitionLevel = level
        request.usesLanguageCorrection = level == .accurate
        if let supported = try? request.supportedRecognitionLanguages() {
            let wanted = ["tr-TR", "en-US"].filter { supported.contains($0) }
            if !wanted.isEmpty { request.recognitionLanguages = wanted }
        }
        try VNImageRequestHandler(cgImage: cg, orientation: o, options: [:]).perform([request])
        return request.results ?? []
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
