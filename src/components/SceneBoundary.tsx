import { Component, type ReactNode } from "react";

interface SceneBoundaryProps {
  children: ReactNode;
}

interface SceneBoundaryState {
  hasError: boolean;
}

export default class SceneBoundary extends Component<
  SceneBoundaryProps,
  SceneBoundaryState
> {
  state: SceneBoundaryState = { hasError: false };

  static getDerivedStateFromError(): SceneBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return <div className="scene-fallback" aria-hidden="true" />;
    }

    return this.props.children;
  }
}
