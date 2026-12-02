import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected application error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      let friendly = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed?.error) {
          friendly = `Database sync error (${parsed.operationType || 'operation'}): ${parsed.error}`;
        }
      } catch {
        // Not a serialized FirestoreErrorInfo JSON string
      }

      return (
        <div className="min-h-screen bg-[#FAF8F4] dark:bg-[#0B110E] flex items-center justify-center p-6">
          <div className="max-w-md w-full fqi-card rounded-2xl p-6 space-y-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-[#B91C1C] dark:text-rose-400 shrink-0 mt-0.5" />
              <div>
                <h1 className="font-serif text-lg font-semibold text-[#1B1E1C] dark:text-[#F2F5F2]">
                  Something interrupted this session
                </h1>
                <p className="text-xs text-[#565E59] dark:text-[#9CA8A1] mt-1 break-words leading-relaxed">
                  {friendly}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-[#12382A] hover:bg-[#0B261C] dark:bg-[#15803D] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reload Food Quality Identifier</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
