// swift encode.swift <frames dir> <frame count> <fps> <out dir>: launch-hd.mp4 (1440p) and launch-small.mp4 (720p, for phones) in HEVC, launch.mp4 (1080p) in H.264 for the rest.
import AVFoundation
import AppKit
import VideoToolbox

let args = CommandLine.arguments
let dir = URL(fileURLWithPath: args[1]), count = Int(args[2])!, fps = Int32(args[3])!, pub = URL(fileURLWithPath: args[4])

func encode(_ name: String, hevc: Bool, width: Int, height: Int, megabytes: Double, audioRate: Int) async {
  let out = pub.appendingPathComponent(name), seconds = Double(count) / Double(fps)
  try? FileManager.default.removeItem(at: out)
  let writer = try! AVAssetWriter(outputURL: out, fileType: .mp4)
  writer.shouldOptimizeForNetworkUse = true
  let rate = Int(megabytes * 8_000_000 / seconds) - audioRate
  let video = AVAssetWriterInput(mediaType: .video, outputSettings: [
    AVVideoCodecKey: hevc ? AVVideoCodecType.hevc : AVVideoCodecType.h264, AVVideoWidthKey: width, AVVideoHeightKey: height,
    AVVideoColorPropertiesKey: [AVVideoColorPrimariesKey: AVVideoColorPrimaries_ITU_R_709_2, AVVideoTransferFunctionKey: AVVideoTransferFunction_ITU_R_709_2, AVVideoYCbCrMatrixKey: AVVideoYCbCrMatrix_ITU_R_709_2],
    AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: rate, AVVideoMaxKeyFrameIntervalKey: Int(fps) * 10, AVVideoExpectedSourceFrameRateKey: fps, AVVideoProfileLevelKey: hevc ? kVTProfileLevel_HEVC_Main_AutoLevel as String : AVVideoProfileLevelH264HighAutoLevel],
  ])
  video.performsMultiPassEncodingIfSupported = true
  let pixels = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: video, sourcePixelBufferAttributes: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA, kCVPixelBufferWidthKey as String: width, kCVPixelBufferHeightKey as String: height])
  let audio = AVAssetWriterInput(mediaType: .audio, outputSettings: [AVFormatIDKey: kAudioFormatMPEG4AAC, AVSampleRateKey: 48000, AVNumberOfChannelsKey: 2, AVEncoderBitRateKey: audioRate])
  writer.add(video); writer.add(audio)
  let asset = AVURLAsset(url: dir.appendingPathComponent("score.wav")), reader = try! AVAssetReader(asset: asset)
  let pcm = AVAssetReaderTrackOutput(track: try! await asset.loadTracks(withMediaType: .audio)[0], outputSettings: [AVFormatIDKey: kAudioFormatLinearPCM, AVLinearPCMBitDepthKey: 16, AVLinearPCMIsFloatKey: false, AVLinearPCMIsBigEndianKey: false, AVLinearPCMIsNonInterleaved: false])
  reader.add(pcm); reader.startReading()
  guard writer.startWriting() else { fatalError("\(writer.error!)") }
  writer.startSession(atSourceTime: .zero)
  let group = DispatchGroup(); group.enter()
  var passes = 0
  video.respondToEachPassDescription(on: DispatchQueue(label: "video \(name)")) {
    guard let pass = video.currentPassDescription else { video.markAsFinished(); group.leave(); return }
    passes += 1
    let frames = pass.sourceTimeRanges.flatMap { r -> [Int] in let r = r.timeRangeValue; return (0..<count).filter { r.containsTime(CMTime(value: CMTimeValue($0), timescale: fps)) } }
    var n = 0
    video.requestMediaDataWhenReady(on: DispatchQueue(label: "pass \(name)")) {
      while video.isReadyForMoreMediaData {
        if n == frames.count { video.markCurrentPassAsFinished(); return }
        autoreleasepool {
          let i = frames[n], src = CGImageSourceCreateWithURL(dir.appendingPathComponent(String(format: "f%05d.jpg", i)) as CFURL, nil)!, image = CGImageSourceCreateImageAtIndex(src, 0, nil)!
          var buffer: CVPixelBuffer?
          CVPixelBufferPoolCreatePixelBuffer(nil, pixels.pixelBufferPool!, &buffer)
          CVPixelBufferLockBaseAddress(buffer!, [])
          let ctx = CGContext(data: CVPixelBufferGetBaseAddress(buffer!), width: width, height: height, bitsPerComponent: 8, bytesPerRow: CVPixelBufferGetBytesPerRow(buffer!), space: image.colorSpace!, bitmapInfo: CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue)!
          ctx.interpolationQuality = .high
          ctx.draw(image, in: CGRect(x: 0, y: 0, width: width, height: height))
          CVPixelBufferUnlockBaseAddress(buffer!, [])
          if !pixels.append(buffer!, withPresentationTime: CMTime(value: CMTimeValue(i), timescale: fps)) { fatalError("\(writer.error!)") }
        }
        n += 1
      }
    }
  }
  group.enter()
  audio.requestMediaDataWhenReady(on: DispatchQueue(label: "audio \(name)")) {
    while audio.isReadyForMoreMediaData {
      guard let sample = pcm.copyNextSampleBuffer() else { audio.markAsFinished(); group.leave(); return }
      audio.append(sample)
    }
  }
  await withCheckedContinuation { done in group.notify(queue: .global()) { done.resume() } }
  await writer.finishWriting()
  guard writer.status == .completed else { fatalError("\(writer.error!)") }
  let size = try! FileManager.default.attributesOfItem(atPath: out.path)[.size] as! Int
  print("\(name): \(String(format: "%.1f", Double(size) / 1_048_576)) MiB, \(rate / 1000) kbit/s, \(passes) pass(es)")
}
// The host refuses any file over 25 MiB. HEVC is far sharper at that size.
await withTaskGroup(of: Void.self) { g in
  g.addTask { await encode("launch-hd.mp4", hevc: true, width: 2560, height: 1440, megabytes: 25, audioRate: 160_000) }
  g.addTask { await encode("launch.mp4", hevc: false, width: 1920, height: 1080, megabytes: 24, audioRate: 160_000) }
  g.addTask { await encode("launch-small.mp4", hevc: true, width: 1280, height: 720, megabytes: 10, audioRate: 128_000) }
}
