import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Ocorreu um erro inesperado ao carregar esta área.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Erro capturado na interface:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F7F9F8] dark:bg-[#0E1514] p-6">
          <div className="max-w-md w-full bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-2xl p-8 text-center">
            <h1 className="text-xl font-semibold text-[#14211E] dark:text-[#ECF2F0]">
              Algo não saiu como esperado
            </h1>
            <p className="mt-3 text-sm text-[#526460] dark:text-[#93ABA6] leading-relaxed">
              Não foi possível exibir esta tela agora. Seus dados salvos permanecem protegidos.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 w-full h-12 rounded-xl bg-[#0F766E] text-white font-medium hover:bg-[#0D645D] transition-colors"
            >
              Recarregar aplicativo
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
