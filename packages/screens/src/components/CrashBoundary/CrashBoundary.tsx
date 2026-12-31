import { Component } from "react";
import { PageProblem } from "@ValenceScreens/components/PageProblem/PageProblem";
import type {
  CrashBoundaryProps,
  CrashBoundaryState,
} from "@ValenceScreens/components/CrashBoundary/CrashBoundary.types";

class CrashBoundary extends Component<CrashBoundaryProps, CrashBoundaryState> {
  static displayName = "CrashBoundary";

  override state: CrashBoundaryState = { thrown: null };

  /**
   * Notes what the app threw while drawing, outside any page that catches its own, so the next draw
   * is the splash screen saying it stopped working rather than a blank window.
   *
   * @param thrown - What was thrown.
   * @returns The state holding it.
   */
  static getDerivedStateFromError(thrown: Error): CrashBoundaryState {
    return { thrown };
  }

  override render() {
    return this.state.thrown === null ? (
      this.props.children
    ) : (
      <PageProblem error={this.state.thrown} />
    );
  }
}

export { CrashBoundary };
