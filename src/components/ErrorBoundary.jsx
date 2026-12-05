import { Component } from 'react';
import { clearAll } from '../services/storage.js';

// Error boundaries must be class components (React has no hook for this yet).
// If anything below crashes while rendering, we show a recovery screen instead of a white page.
export default class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error('The app crashed:', error, info.componentStack);
  }

  handleReset = () => {
    clearAll();
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div
        role="alert"
        className="mx-auto mt-24 max-w-md rounded-lg border border-danger bg-card p-6"
      >
        <h1 className="font-display text-2xl font-semibold text-danger">Something went wrong</h1>
        <p className="mt-2 text-muted">
          The planner hit an unexpected error. Try again. If it keeps happening, reset the saved
          data on this device.
        </p>
        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={() => this.setState({ hasError: false })}
            className="rounded-md bg-brand px-4 py-2 font-medium text-on-brand"
          >
            Try again
          </button>
          <button
            type="button"
            onClick={this.handleReset}
            className="rounded-md border border-line px-4 py-2 font-medium"
          >
            Reset saved data
          </button>
        </div>
      </div>
    );
  }
}
