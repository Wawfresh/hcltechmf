import React, { Component, ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false
  };

  public static getDerivedStateFromError(_: Error): State {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.warn('[ErrorBoundary] Caught render error, auto-refreshing stale session:', error, errorInfo);
    try {
      if (!sessionStorage.getItem('hcltechmf_reloaded')) {
        sessionStorage.setItem('hcltechmf_reloaded', 'true');
        window.location.reload();
      }
    } catch {}
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#080C14] text-slate-100 flex flex-col items-center justify-center p-6 text-center">
          <div className="max-w-md bg-[#0a0f1d] border border-amber-500/20 rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="text-amber-400 font-bold text-lg">Updating Sovereign Portal...</div>
            <p className="text-xs text-slate-400 leading-relaxed">
              A fresh security update was deployed. Click below to load the latest institutional portal session.
            </p>
            <button
              onClick={() => {
                try { sessionStorage.removeItem('hcltechmf_reloaded'); } catch {}
                window.location.reload();
              }}
              className="gold-button w-full py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider"
            >
              Refresh Portal Session
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

// Filter out third-party Tawk.to widget logger console errors
if (typeof window !== 'undefined') {
  const originalConsoleError = console.error;
  console.error = (...args: any[]) => {
    const msg = args.map(a => String(a || '')).join(' ');
    if (msg.includes('Tawk') || msg.includes('tawk.to')) {
      return;
    }
    originalConsoleError.apply(console, args);
  };

  window.addEventListener('error', (event) => {
    if (
      event.filename?.includes('tawk.to') ||
      event.message?.includes('Tawk') ||
      event.message === 'Script error.'
    ) {
      event.stopImmediatePropagation();
      event.preventDefault();
    }
  }, true);

  window.addEventListener('unhandledrejection', (event) => {
    const reasonStr = String(event.reason || '');
    if (
      reasonStr.includes('Tawk') ||
      reasonStr.includes('Script error') ||
      reasonStr.includes('WebSocket closed without opened')
    ) {
      event.stopImmediatePropagation();
      event.preventDefault();
    }
  }, true);
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
