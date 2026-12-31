import ExpoModulesCore

/// Words picked from outside the keyboard to be searched for, and which pick it was, so the same words
/// picked again are still a change.
struct ChosenSearch: Record {
  @Field var words: String = ""
  @Field var at: Int = 0
}

/// The television's own search screen, offered to JavaScript as a view to put Valence's results in.
public class ValenceSearchModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ValenceSearch")

    View(ValenceSearchView.self) {
      Events("onChangeText", "onResultsLayout")

      Prop("placeholder") { (view: ValenceSearchView, placeholder: String) in
        view.placeholder = placeholder
      }

      Prop("chosen") { (view: ValenceSearchView, chosen: ChosenSearch?) in
        view.choose(chosen?.words)
      }

      Prop("upTo") { (view: ValenceSearchView, tag: Int?) in
        view.upToTag = tag
      }
    }
  }
}
