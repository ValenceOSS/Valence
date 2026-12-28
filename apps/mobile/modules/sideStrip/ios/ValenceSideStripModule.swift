import ExpoModulesCore
import UIKit

/// Where the system draws its status — the clock, the signal and the battery — on the screen.
///
/// A folding phone moves them into a strip down the side of its screen, under the island, and
/// anything an app lays in that strip has to start below them and share their centre line. Only
/// UIKit knows where they are, so this asks the scene the app is drawn in.
public class ValenceSideStripModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ValenceSideStrip")

    AsyncFunction("statusFrame") { () -> [String: Double]? in
      MainActor.assumeIsolated {
        let scene = UIApplication.shared.connectedScenes
          .compactMap { $0 as? UIWindowScene }
          .first { $0.activationState == .foregroundActive }

        guard let frame = scene?.statusBarManager?.statusBarFrame, !frame.isEmpty else {
          return nil
        }

        return [
          "x": Double(frame.minX),
          "y": Double(frame.minY),
          "width": Double(frame.width),
          "height": Double(frame.height),
        ]
      }
    }.runOnQueue(.main)

    AsyncFunction("theTopRow") { (promise: Promise) in
      MainActor.assumeIsolated {
        TopRowReading.read(into: promise)
      }
    }.runOnQueue(.main)
  }
}

/// What a phone keeps along the top of its screen: whether it folds, and where its cameras sit.
///
/// A folding phone keeps its clock at the right of that row, leaving the rest of it free, and
/// says so whichever way it is held only through its hinge, which no other phone has. Its cameras
/// are asked for even while they are off, since they take their part of the row all the same.
@MainActor
private final class TopRowReading {
  private static let hingeAnswersWithin: TimeInterval = 1

  private var isDone = false

  private var listening: UIInteraction?

  /// Reads the row and resolves the promise with it once the hinge has answered, or once it has
  /// had long enough to. A hinge whose status is unknown is no answer, since a phone that does not
  /// fold gives one each time the app comes back to the front.
  static func read(into promise: Promise) {
    let window = UIApplication.shared.connectedScenes
      .compactMap { $0 as? UIWindowScene }
      .first { $0.activationState == .foregroundActive }?
      .keyWindow

    #if canImport(UIKit, _version: 9127.0.85)
    if #available(iOS 27.1, *), let window {
      TopRowReading().listen(to: window, into: promise)
      return
    }
    #endif

    promise.resolve(["hasAHinge": false, "cameras": [[String: Double]]()])
  }

  #if canImport(UIKit, _version: 9127.0.85)
  @available(iOS 27.1, *)
  private func listen(to window: UIWindow, into promise: Promise) {
    let cameras = window.reservedRegions(kind: .occlusion, options: .includeInactive).map {
      [
        "x": Double($0.frame.minX),
        "y": Double($0.frame.minY),
        "width": Double($0.frame.width),
        "height": Double($0.frame.height),
      ]
    }
    let hinge = UIHingeInteraction { [self] _, update in
      guard update.hinge?.status != .unknown else {
        return
      }
      finish(hasAHinge: update.hinge != nil, cameras: cameras, window: window, promise: promise)
    }
    listening = hinge
    window.addInteraction(hinge)

    DispatchQueue.main.asyncAfter(deadline: .now() + Self.hingeAnswersWithin) { [self] in
      MainActor.assumeIsolated {
        finish(hasAHinge: false, cameras: cameras, window: window, promise: promise)
      }
    }
  }
  #endif

  /// Resolves the promise with the row the first time it is called, and stops listening.
  private func finish(
    hasAHinge: Bool,
    cameras: [[String: Double]],
    window: UIWindow,
    promise: Promise
  ) {
    guard !isDone else {
      return
    }
    isDone = true
    if let listening {
      window.removeInteraction(listening)
    }
    listening = nil
    promise.resolve(["hasAHinge": hasAHinge, "cameras": cameras])
  }
}
