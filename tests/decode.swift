import Foundation
import CoreImage

let context = CIContext(options: [.useSoftwareRenderer: true])
let detector = CIDetector(ofType: CIDetectorTypeQRCode, context: context, options: [CIDetectorAccuracy: CIDetectorAccuracyHigh])!
for file in CommandLine.arguments.dropFirst() {
    guard let image = CIImage(contentsOf: URL(fileURLWithPath: file)) else { exit(2) }
    let codes = detector.features(in: image).compactMap { ($0 as? CIQRCodeFeature)?.messageString }
    print(codes.first ?? "unreadable")
}
