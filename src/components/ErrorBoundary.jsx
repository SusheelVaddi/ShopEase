import { Component } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

/**
 * Top-level React ErrorBoundary preventing blank screens on unexpected runtime errors
 * and offering safe recovery or localStorage reset options.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected error occurred.',
    };
  }

  handleReload = () => {
    window.location.reload();
  };

  handleResetAndReload = () => {
    try {
      for (const key of Object.keys(localStorage)) {
        if (key.startsWith('shopease_')) {
          localStorage.removeItem(key);
        }
      }
    } catch {
      // Ignore storage errors
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-surface p-6 text-on-surface">
          <div className="w-full max-w-md rounded-[20px] border border-outline-variant bg-surface-lowest p-8 text-center shadow-lg">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-[12px] bg-error-container text-error">
              <AlertTriangle className="h-7 w-7" />
            </div>
            <h1 className="font-display mt-4 text-xl font-bold text-on-surface">
              Something went wrong
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-on-surface-variant">
              {this.state.errorMessage}
            </p>
            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={this.handleReload}
                className="inline-flex items-center justify-center gap-2 rounded-[8px] bg-primary px-5 py-2.5 text-xs font-semibold text-on-primary hover:bg-primary-hover"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reload Storefront
              </button>
              <button
                type="button"
                onClick={this.handleResetAndReload}
                className="rounded-[8px] border border-outline-variant bg-surface-low px-4 py-2.5 text-xs font-semibold text-on-surface hover:bg-surface-container"
              >
                Reset Saved Data
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
