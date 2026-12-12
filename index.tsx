import React from 'react';
import {createRoot} from 'react-dom/client';
import App from './App';

const SAFE_POINTER_LOCK_PATCHED = '__playgroundSafePointerLockPatched__';

function ensureSafePointerLockPatch(): void {
  if (typeof Element === 'undefined' || !Element.prototype) return;
  try {
    if (Reflect.get(Element.prototype, SAFE_POINTER_LOCK_PATCHED)) return;
    const nativeRequestPointerLock = Element.prototype.requestPointerLock;
    if (typeof nativeRequestPointerLock !== 'function') return;
    Object.defineProperty(Element.prototype, SAFE_POINTER_LOCK_PATCHED, {
      value: true,
      configurable: true,
    });
    Element.prototype.requestPointerLock = function patchedRequestPointerLock(
      this: Element,
      ...args: Parameters<Element['requestPointerLock']>
    ): ReturnType<Element['requestPointerLock']> {
      try {
        const result = nativeRequestPointerLock.apply(this, args);
        Promise.resolve(result).catch(() => {});
        return result;
      } catch (err) {
        const rejected = Promise.reject(err);
        rejected.catch(() => {});
        return rejected;
      }
    };
  } catch {
    // Ignore frozen Element.prototype realms.
  }
}

ensureSafePointerLockPatch();

interface ErrorBoundaryState {
  errorMessage: string | null;
  stackTrace: string | null;
}

class RuntimeErrorBoundary extends React.Component<
  {children: React.ReactNode},
  ErrorBoundaryState
> {
  constructor(props: {children: React.ReactNode}) {
    super(props);
    this.state = {errorMessage: null, stackTrace: null};
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const err = error instanceof Error ? error : new Error(String(error));
    return {
      errorMessage: err.message || 'Unknown runtime error',
      stackTrace: err.stack || null,
    };
  }

  componentDidCatch(error: unknown): void {
    const err = error instanceof Error ? error : new Error(String(error));
    this.setState({
      errorMessage: err.message || 'Unknown runtime error',
      stackTrace: err.stack || null,
    });
  }

  render() {
    if (this.state.errorMessage) {
      return (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: '#0b0f17',
            color: '#f8fafc',
            padding: '16px',
            overflow: 'auto',
            fontFamily: 'monospace',
            fontSize: '12px',
            zIndex: 99999,
            direction: 'ltr',
            textAlign: 'left',
          }}>
          <div style={{color: '#f87171', fontWeight: 'bold', fontSize: '14px', marginBottom: '8px'}}>
            Runtime Crash Caught:
          </div>
          <div style={{color: '#fde047', marginBottom: '12px', whiteSpace: 'pre-wrap'}}>
            {this.state.errorMessage}
          </div>
          {this.state.stackTrace && (
            <pre style={{color: '#cbd5e1', whiteSpace: 'pre-wrap', margin: 0}}>
              {this.state.stackTrace}
            </pre>
          )}
        </div>
      );
    }
    return this.props.children;
  }
}

function showGlobalErrorOverlay(title: string, detail: string): void {
  const rootEl = document.getElementById('root');
  if (!rootEl) return;
  const existing = document.getElementById('sezar-runtime-error-box');
  if (existing) existing.remove();

  const box = document.createElement('div');
  box.id = 'sezar-runtime-error-box';
  box.style.cssText =
    'position:fixed;inset:0;background:#0b0f17;color:#f8fafc;padding:16px;overflow:auto;font-family:monospace;font-size:12px;z-index:99999;direction:ltr;text-align:left;';

  const heading = document.createElement('div');
  heading.style.cssText = 'color:#f87171;font-weight:bold;font-size:14px;margin-bottom:8px;';
  heading.textContent = title;

  const pre = document.createElement('pre');
  pre.style.cssText = 'color:#fde047;white-space:pre-wrap;margin:0;';
  pre.textContent = detail;

  box.appendChild(heading);
  box.appendChild(pre);
  rootEl.appendChild(box);
}

window.addEventListener('error', (event) => {
  const msg = event.message || 'Window error';
  const loc = event.filename ? `\n${event.filename}:${event.lineno}:${event.colno}` : '';
  const stack = event.error?.stack ? `\n${event.error.stack}` : '';
  showGlobalErrorOverlay('Window Error:', `${msg}${loc}${stack}`);
});

window.addEventListener('unhandledrejection', (event) => {
  const reason =
    event.reason instanceof Error
      ? `${event.reason.message}\n${event.reason.stack || ''}`
      : String(event.reason);
  showGlobalErrorOverlay('Unhandled Promise Rejection:', reason);
});

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root element not found');
}

const root = createRoot(rootElement);

root.render(
  <div
    style={{
      position: 'relative',
      width: '100vw',
      height: '100vh',
      overflow: 'hidden',
    }}>
    <RuntimeErrorBoundary>
      <App />
    </RuntimeErrorBoundary>
  </div>,
);
