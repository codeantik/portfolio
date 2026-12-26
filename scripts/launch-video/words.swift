// swift words.swift: listens to voice/*.wav (on this Mac, nothing is sent anywhere) and writes when each word is said to words.json: { line: [[word, seconds], ...] }.
// The pencil, the notes and the camera follow these times, so run it after every new recording. Needs macOS 26.
import AVFoundation
import Speech

let here = URL(fileURLWithPath: #filePath).deletingLastPathComponent(), folder = CommandLine.arguments.dropFirst().first.map { URL(fileURLWithPath: $0) } ?? here.appendingPathComponent("voice")
let installed = await SpeechTranscriber.installedLocales.map(\.identifier), locale = Locale(identifier: installed.first { $0 == "en_US" } ?? installed.first { $0.hasPrefix("en") } ?? "en_US")
var heard: [String: [[Any]]] = [:]
for file in try FileManager.default.contentsOfDirectory(at: folder, includingPropertiesForKeys: nil).filter({ $0.pathExtension == "wav" }).sorted(by: { $0.path < $1.path }) {
  let transcriber = SpeechTranscriber(locale: locale, transcriptionOptions: [], reportingOptions: [], attributeOptions: [.audioTimeRange]), analyzer = SpeechAnalyzer(modules: [transcriber])
  let reading = Task { var words: [[Any]] = []; for try await result in transcriber.results { for run in result.text.runs { let word = String(result.text[run.range].characters).trimmingCharacters(in: .whitespacesAndNewlines); if let range = run.audioTimeRange, !word.isEmpty { words.append([word, (range.start.seconds * 100).rounded() / 100]) } } }; return words }
  if let last = try await analyzer.analyzeSequence(from: AVAudioFile(forReading: file)) { try await analyzer.finalizeAndFinish(through: last) } else { await analyzer.cancelAndFinishNow() }
  let id = file.deletingPathExtension().lastPathComponent; heard[id] = try await reading.value; print(id, "|", heard[id]!.map { "\($0[0])[\($0[1])]" }.joined(separator: " "))
}
if CommandLine.arguments.count < 2 { try JSONSerialization.data(withJSONObject: heard, options: [.sortedKeys]).write(to: here.appendingPathComponent("words.json")) }
