import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Home2DView } from '../features/home-2d/Home2DView';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class WebGLErrorBoundary extends Component<Props, State> {
  public state: State = { hasError: false };

  public static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[Bloom & Brew 3D] Fallback to 2D due to WebGL/Render error:', error, info);
  }

  public render(): ReactNode {
    if (this.state.hasError) {
      return <Home2DView />;
    }
    return this.props.children;
  }
}
