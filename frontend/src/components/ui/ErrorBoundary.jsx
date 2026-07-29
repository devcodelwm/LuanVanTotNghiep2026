import React from 'react';
import Button from './Button';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    this.props.onError?.(error, info);
  }

  handleReset = () => {
    this.setState({ hasError: false });
    this.props.onReset?.();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-[240px] flex-col items-center justify-center rounded-lg border border-outline-variant/60 bg-surface-container-lowest p-8 text-center">
        <span className="material-symbols-outlined mb-3 text-5xl text-primary">error</span>
        <h2 className="text-lg font-extrabold text-on-surface">{this.props.title || 'Da co loi xay ra'}</h2>
        <p className="mt-2 max-w-md text-sm text-on-surface-variant">
          {this.props.message || 'Vui long thu lai hoac tai lai trang.'}
        </p>
        <Button className="mt-5" onClick={this.handleReset}>Thu lai</Button>
      </div>
    );
  }
}

export default ErrorBoundary;
