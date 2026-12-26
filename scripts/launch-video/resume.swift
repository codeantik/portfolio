// swift resume.swift <resume.pdf> <out dir>: the first page as resume.png (6 pixels a point), and where each word is in resume.json ([word, x, y, w, h] in points from the top left).
import AppKit
import PDFKit

let args = CommandLine.arguments, out = URL(fileURLWithPath: args[2]), document = PDFDocument(url: URL(fileURLWithPath: args[1]))!, page = document.page(at: 0)!, box = page.bounds(for: .mediaBox), scale = 6.0
let ctx = CGContext(data: nil, width: Int(box.width * scale), height: Int(box.height * scale), bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
ctx.setFillColor(.white); ctx.fill(CGRect(x: 0, y: 0, width: ctx.width, height: ctx.height)); ctx.scaleBy(x: scale, y: scale)
page.displaysAnnotations = false; page.draw(with: .mediaBox, to: ctx)
try! NSBitmapImageRep(cgImage: ctx.makeImage()!).representation(using: .png, properties: [:])!.write(to: out.appendingPathComponent("resume.png"))
let text = page.string!, words = try! NSRegularExpression(pattern: "\\S+").matches(in: text, range: NSRange(text.startIndex..., in: text)).map { m -> [Any] in
  let b = page.selection(for: m.range)!.bounds(for: page); return [(text as NSString).substring(with: m.range), b.minX, box.height - b.maxY, b.width, b.height]
}
try! JSONSerialization.data(withJSONObject: ["width": box.width, "height": box.height, "words": words]).write(to: out.appendingPathComponent("resume.json"))
print("resume: \(words.count) words")
