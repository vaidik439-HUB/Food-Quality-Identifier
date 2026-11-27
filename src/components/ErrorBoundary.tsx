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
        <div className="min-h-screen bg-[#F6FAF8] dark:bg-[#060A11] flex items-center justify-center p-6">
          <div className="max-w-md w-full bv-card rounded-2xl p-6 space-y-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-[#E11D48] dark:text-rose-400 shrink-0 mt-0.5" />
              <div>
                <h1 className="text-base font-bold text-[#1E293B] dark:text-slate-100">
                  Something interrupted this session
                </h1>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 break-words leading-relaxed">
                  {friendly}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-[#087F5B] hover:bg-[#066346] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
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
