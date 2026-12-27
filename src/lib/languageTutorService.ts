import { auth } from './firebase';

export interface LanguageTutorMessage {
  role: 'user' | 'assistant';
  content: string;
}

export async function sendLanguageTutorTurn(
  language: 'en' | 'es',
  age: number | null,
  messages: LanguageTutorMessage[]
): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('Entre novamente no Saluve para conversar com o tutor.');

  const token = await user.getIdToken();
  const response = await fetch('/api/language/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ language, age, messages: messages.slice(-12) }),
  });

  const data = await response.json().catch(() => ({})) as {
    success?: boolean;
    reply?: string;
    error?: string;
  };
  if (!response.ok || !data.success || !data.reply) {
    throw new Error(data.error || 'Não foi possível conversar com o tutor agora.');
  }
  return data.reply;
}
