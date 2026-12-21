import ExpoModulesCore
import SwiftUI
import UIKit

/// Draws the system's Liquid Glass behind whatever it holds — refracting and tinting what lies
/// behind it and catching the light along its edge — where the television has it, from tvOS 26, and
/// Apple's dark frosted blur where it does not. The glass is SwiftUI's, since UIKit's glass effect
/// draws nothing on the television, held in a clear hosting view added before anything React Native
/// puts in and drawn beneath it, so the places React Native keeps for its own views stay true. It
/// is rounded to the given radius, or into a capsule where the radius is more than half its height.
final class ValenceGlassView: ExpoView {
  var cornerRadius: CGFloat = 0 {
    didSet { setNeedsLayout() }
  }

  private var hosting: AnyObject?

  private lazy var backing: UIView = {
    if #available(tvOS 26.0, iOS 26.0, *) {
      let controller = UIHostingController(rootView: GlassBacking(radius: 0, isCapsule: true))
      controller.view.backgroundColor = .clear
      controller.safeAreaRegions = []
      hosting = controller
      return controller.view
    }

    let blur = UIVisualEffectView(effect: UIBlurEffect(style: .dark))
    blur.clipsToBounds = true
    return blur
  }()

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    backing.isUserInteractionEnabled = false
    backing.layer.zPosition = -1
    addSubview(backing)
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    backing.frame = bounds

    let isCapsule = cornerRadius * 2 >= bounds.height

    if #available(tvOS 26.0, iOS 26.0, *),
      let controller = hosting as? UIHostingController<GlassBacking>
    {
      controller.rootView = GlassBacking(radius: cornerRadius, isCapsule: isCapsule)
    } else {
      backing.layer.cornerRadius = isCapsule ? bounds.height / 2 : cornerRadius
      backing.layer.cornerCurve = .continuous
    }
  }
}

/// SwiftUI's Liquid Glass filling the space it is given, in a capsule or a rounded rectangle,
/// tinted dark so the words on it stay clear over a bright picture.
@available(tvOS 26.0, iOS 26.0, *)
private struct GlassBacking: View {
  let radius: CGFloat
  let isCapsule: Bool

  var body: some View {
    if isCapsule {
      Color.clear.glassEffect(.regular.tint(.black.opacity(0.4)), in: Capsule()).ignoresSafeArea()
    } else {
      Color.clear
        .glassEffect(
          .regular.tint(.black.opacity(0.4)),
          in: RoundedRectangle(cornerRadius: radius, style: .continuous)
        )
        .ignoresSafeArea()
    }
  }
}
