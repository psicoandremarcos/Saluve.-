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
        <div className="min-h-screen bg-[#F3F6F4] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#CFE0DC] rounded-2xl p-8 text-center shadow-[0_1px_3px_rgba(18,63,70,0.06),0_20px_40px_-24px_rgba(18,63,70,0.16)]">
            <div className="w-12 h-12 rounded-xl bg-[#FFF0EB] border border-[#FFCAB6] text-[#FF6F61] flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="font-display text-xl font-bold text-[#123F46] mb-2">
              Algo precisou ser interrompido
            </h2>
            <p className="text-sm text-[#385558] mb-6 leading-relaxed">{friendlyMsg}</p>
            <button
              type="button"
              onClick={this.handleReset}
              className="saluve-btn-tactile min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#21B8A8] text-white text-sm font-semibold hover:bg-[#169487] transition-colors whitespace-nowrap cursor-pointer"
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
