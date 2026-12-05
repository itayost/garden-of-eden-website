"use client";

import { Component, type ReactNode } from "react";
import { LevelCardError } from "./LevelCardError";

interface State {
  failed: boolean;
}

/**
 * Keeps a level card that fails to render from taking the dashboard down: it
 * shows the card's own error state with a retry instead. Read errors never
 * reach it; `loadOwnLevel()` answers `failed` and the section shows the same
 * state.
 */
export class LevelCardBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: Error): void {
    console.error("[player-levels] level card render failed:", error.message);
  }

  render(): ReactNode {
    if (!this.state.failed) return this.props.children;
    return <LevelCardError onReset={() => this.setState({ failed: false })} />;
  }
}
