import React, { Component, ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
  };

  public static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught application error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0B0B0D] text-[#F4F3EF] flex flex-col items-center justify-center p-6 text-center">
          <p className="text-xs font-mono uppercase tracking-[0.2em] text-[#D4AF6A] mb-3">
            The Fabri Studio
          </p>
          <h1 className="text-3xl sm:text-4xl font-display font-medium tracking-tight mb-4">
            Something interrupted the experience.
          </h1>
          <p className="text-sm text-white/60 max-w-md mb-8 leading-relaxed">
            Please reload the page to restore the studio experience.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-3 rounded-full bg-white text-[#111111] text-xs font-medium hover:bg-cream-100 transition"
          >
            Reload Studio
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
