import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || 'Erro inesperado na aplicação.' };
  }

  componentDidCatch(error: Error) {
    console.error('Saluve ErrorBoundary:', error);
  }

  handleReset = () => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      let friendlyMsg = 'Ocorreu um erro ao carregar este módulo.';
      if (this.state.message.includes('Missing or insufficient permissions')) {
        friendlyMsg =
          'Acesso negado pelo servidor de segurança. Verifique se sua conta está aprovada e possui permissão para este registro.';
      }
      return (
        <div className="saluve-error-screen min-h-screen bg-[#F7F8F5] flex items-center justify-center p-6">
          <div className="saluve-error-card max-w-md w-full bg-white border border-[#E4E7E2] rounded-2xl p-8 text-center">
            <div className="w-12 h-12 rounded-xl bg-amber-50 text-[#DC6819] flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="font-display text-lg font-bold text-[#14212B] mb-2">
              Algo precisou ser interrompido
            </h2>
            <p className="text-sm text-[#52606D] mb-6 leading-relaxed">{friendlyMsg}</p>
            <button
              onClick={this.handleReset}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B74B8] text-white text-sm font-medium hover:bg-[#09619b] transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              Recarregar aplicativo
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
