import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected rendering error occurred.'
    };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Noodle UI ErrorBoundary caught error:', error, errorInfo);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    this.setState({ hasError: false, errorMessage: '' });
    window.location.assign('/');
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FFFAFA] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-3xl border border-[#F1D9DC] shadow-xl p-8 text-center space-y-4">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-[#FCE8E8] text-[#8F2638] flex items-center justify-center font-black text-xl">
              !
            </div>
            <h1 className="font-display font-black text-xl text-[#24151A]">
              Something went wrong
            </h1>
            <p className="text-xs text-[#66565A] leading-relaxed">
              We hit an unexpected issue while loading this view. Your cart and account are safe.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={this.handleReload}
                className="px-5 py-2.5 rounded-xl bg-[#C94C5A] hover:bg-[#A93647] text-white text-xs font-bold transition"
              >
                Reload Page
              </button>
              <button
                type="button"
                onClick={this.handleGoHome}
                className="px-5 py-2.5 rounded-xl bg-[#FCE8E8] hover:bg-[#F8D7DA] text-[#8F2638] text-xs font-bold transition"
              >
                Return Home
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
