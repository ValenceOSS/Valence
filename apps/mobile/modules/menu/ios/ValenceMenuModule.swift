import ExpoModulesCore
import UIKit

/// The system's menu, dropped from a control React Native draws.
///
/// The system lifts whatever is drawn inside a menu's button away from the page as the menu opens
/// and, once it closes, settles it back where it stood when it opened, so on a page scrolled
/// meanwhile it lands over the wrong part of it. This is UIKit's own menu button, unseen over the
/// control, so there is nothing of it to lift, and it says when its menu opens and when it starts
/// to close, for the control beneath to answer as it likes.
public class ValenceMenuModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ValenceMenu")

    View(ValenceMenuView.self) {
      Events("onChoose", "onOpen", "onClose")

      Prop("items") { (view: ValenceMenuView, items: [AMenuChoice]) in
        view.items = items
      }
    }
  }
}

/// One thing the menu offers: what it says, its SF Symbol or a picture drawn as a small circle in
/// its place, such as somebody's face, whether it is the one chosen, whether it removes something,
/// and whether a line goes above it.
struct AMenuChoice: Record {
  @Field var id: String = ""
  @Field var label: String = ""
  @Field var symbol: String? = nil
  @Field var picture: String? = nil
  @Field var isChosen: Bool = false
  @Field var isDestructive: Bool = false
  @Field var startsAGroup: Bool = false
}

/// Lays an unseen menu button over the control drawn beneath it, the size of the view, and says
/// when its menu opens and closes and which item was picked.
public class ValenceMenuView: ExpoView {
  let onChoose = EventDispatcher()
  let onOpen = EventDispatcher()
  let onClose = EventDispatcher()

  private let opener = MenuOpener(type: .custom)

  private var pictures: [String: UIImage] = [:]

  private var fetching: Set<String> = []

  var items: [AMenuChoice] = [] {
    didSet {
      opener.menu = theMenu()
      fetchPictures()
    }
  }

  public required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)

    opener.showsMenuAsPrimaryAction = true
    opener.onOpen = { [weak self] in
      self?.onOpen()
    }
    opener.onClose = { [weak self] in
      self?.onClose()
    }
    addSubview(opener)
  }

  public override func layoutSubviews() {
    super.layoutSubviews()

    opener.frame = bounds
  }

  /// The menu, its items grouped between the lines asked for and each group drawn in place.
  private func theMenu() -> UIMenu {
    var groups: [[UIMenuElement]] = []

    for item in items {
      if groups.isEmpty || item.startsAGroup {
        groups.append([])
      }

      groups[groups.count - 1].append(action(for: item))
    }

    return UIMenu(children: groups.map { UIMenu(options: .displayInline, children: $0) })
  }

  /// One item as the system draws it, saying its id when picked. An item with a picture keeps it
  /// when chosen and is ticked beside it; one with a symbol shows a tick in the symbol's place.
  private func action(for item: AMenuChoice) -> UIAction {
    let picture = item.picture.flatMap { pictures[$0] }
    let symbol = item.isChosen && item.picture == nil ? "checkmark" : item.symbol
    let action = UIAction(
      title: item.label,
      image: picture ?? symbol.flatMap { UIImage(systemName: $0) }
    ) { [weak self] _ in
      self?.onChoose(["id": item.id])
    }

    if item.picture != nil && item.isChosen {
      action.state = .on
    }

    if item.isDestructive {
      action.attributes = .destructive
    }

    return action
  }
}

extension ValenceMenuView {
  /// Fetches the pictures the items name that are not held yet, with the app's own cookies, and
  /// draws the menu again as each one arrives.
  func fetchPictures() {
    for address in Set(items.compactMap(\.picture)) where pictures[address] == nil && !fetching.contains(address) {
      guard let url = URL(string: address) else {
        continue
      }

      fetching.insert(address)

      URLSession.shared.dataTask(with: url) { [weak self] data, _, _ in
        let circle = data.flatMap { UIImage(data: $0) }.map { roundel(of: $0) }

        DispatchQueue.main.async {
          guard let self else {
            return
          }

          self.fetching.remove(address)

          if let circle {
            self.pictures[address] = circle
            self.opener.menu = self.theMenu()
          }
        }
      }.resume()
    }
  }
}

/// A picture cropped to fill a small circle, drawn as it is rather than tinted like a symbol.
private func roundel(of picture: UIImage) -> UIImage {
  let side: CGFloat = 28
  let format = UIGraphicsImageRendererFormat()
  format.scale = UIScreen.main.scale

  let drawn = UIGraphicsImageRenderer(size: CGSize(width: side, height: side), format: format).image { _ in
    UIBezierPath(ovalIn: CGRect(x: 0, y: 0, width: side, height: side)).addClip()

    let scale = max(side / picture.size.width, side / picture.size.height)
    let size = CGSize(width: picture.size.width * scale, height: picture.size.height * scale)

    picture.draw(in: CGRect(x: (side - size.width) / 2, y: (side - size.height) / 2, width: size.width, height: size.height))
  }

  return drawn.withRenderingMode(.alwaysOriginal)
}

/// The menu button, which says when its menu opens and when it starts to close.
final class MenuOpener: UIButton {
  var onOpen: () -> Void = {}

  var onClose: () -> Void = {}

  override func contextMenuInteraction(
    _ interaction: UIContextMenuInteraction,
    willDisplayMenuFor configuration: UIContextMenuConfiguration,
    animator: UIContextMenuInteractionAnimating?
  ) {
    super.contextMenuInteraction(interaction, willDisplayMenuFor: configuration, animator: animator)

    onOpen()
  }

  override func contextMenuInteraction(
    _ interaction: UIContextMenuInteraction,
    willEndFor configuration: UIContextMenuConfiguration,
    animator: UIContextMenuInteractionAnimating?
  ) {
    super.contextMenuInteraction(interaction, willEndFor: configuration, animator: animator)

    onClose()
  }
}
