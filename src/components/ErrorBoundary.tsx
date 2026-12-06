import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, message: '' });
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0C0B0A] text-[#F5EFE6] flex items-center justify-center p-6">
          <div className="max-w-lg w-full border border-[#C89D4C]/30 bg-[#141210] p-8 rounded-2xl">
            <p className="text-xs uppercase tracking-[0.2em] text-[#C89D4C] mb-3">
              Application Recovery
            </p>
            <h1 className="font-serif text-3xl font-semibold text-[#F8F4EC] mb-3">
              Unable to complete that action
            </h1>
            <p className="text-sm text-[#B8B0A4] leading-relaxed mb-6 break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={this.handleReset}
              className="px-5 py-2.5 bg-[#C89D4C] text-[#0C0B0A] font-medium text-sm rounded-lg hover:bg-[#D9B063] transition-colors whitespace-nowrap"
            >
              Return to Invitation
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
