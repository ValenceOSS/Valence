import { Component } from 'react';
import { z } from 'zod';
import { ProblemNotice } from '@ValenceScreens/components/ProblemNotice/ProblemNotice';
import type { CrashBoundaryProps, CrashBoundaryState } from './CrashBoundary.types';

const ThrownSchema = z.object({ message: z.string() });

class CrashBoundary extends Component<CrashBoundaryProps, CrashBoundaryState> {
  static displayName = 'CrashBoundary';

  override state: CrashBoundaryState = { hasFailed: false, message: null };

  /**
   * Notes that the part it holds threw while drawing, and what it said, so the next draw says the
   * part stopped working in its own place and the rest of the page carries on.
   *
   * @param thrown - What the part threw.
   * @returns The state saying it failed.
   */
  static getDerivedStateFromError(thrown: Error): CrashBoundaryState {
    const said = ThrownSchema.safeParse(thrown);

    return { hasFailed: true, message: said.success ? said.data.message : null };
  }

  override render() {
    if (!this.state.hasFailed) {
      return this.props.children;
    }

    return (
      <ProblemNotice
        message={this.state.message}
        size={this.props.size}
        onTryAgain={() => {
          this.setState({ hasFailed: false, message: null });
        }}
      />
    );
  }
}

export { CrashBoundary };
