import { Capacitor } from '@capacitor/core';

// No app nativo (Capacitor) nao existe servidor na origem https://localhost,
// entao as chamadas /api precisam ir para o dominio de producao.
export const API_BASE_URL = Capacitor.isNativePlatform() ? 'https://saluve.andremarcos-am11.workers.dev' : '';

export function apiUrl(path: string): string {
  return `${API_BASE_URL}${path}`;
}
