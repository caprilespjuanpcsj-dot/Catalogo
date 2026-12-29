import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = { hasError: false };

  public static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('UI ErrorBoundary caught error:', error.message, info.componentStack);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-white px-6 text-center text-[#0F172A] dark:bg-[#0F172A] dark:text-white">
          <div className="max-w-md rounded-2xl border border-black/[0.08] bg-[#F5F5F7] p-8 dark:border-white/10 dark:bg-[#1E293B]">
            <h1 className="text-xl font-semibold tracking-tight">Algo salió mal</h1>
            <p className="mt-2 text-sm text-[#475569] dark:text-[#CACACA]">
              No se pudo completar la acción de forma segura. Recarga la página para continuar.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex min-h-[42px] items-center justify-center rounded-xl border border-[#EAB308]/35 bg-[#FDE68A] px-5 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-[#FCD34D] dark:border-transparent"
            >
              Recargar página
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
