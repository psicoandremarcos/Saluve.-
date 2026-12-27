# Tutor de idiomas Saluve — aula conduzida pela Lumi

Correção de escopo: o tutor **não é chatbot**. A Lumi é uma personagem infantil virtual original da Saluve (outra criança amigável, com expressões, piscar, aceno, comemoração e boca animada enquanto o áudio toca) que conduz a aula. Sem avatar estático com balões e sem copiar personagens de terceiros.

## Fluxo da aula

1. **Conhecer** — a Lumi se apresenta e explica em português o que será aprendido.
2. **Aprender** — apresenta a palavra/frase no idioma, com significado, exemplo e dica em português.
3. **Escutar** — pronuncia em áudio (TTS no idioma), com botões de repetir pronúncia e interromper.
4. **Repetir** — pede a repetição ("Agora repita comigo") e escuta pelo microfone somente após autorização do responsável.
5. **Celebrar / corrigir** — elogia e avança, ou corrige gentilmente em português, demonstra de novo e pede nova tentativa.

Exemplo: "Hoje vamos aprender a falar bom dia em inglês!" → "Good morning!" → "Agora repita comigo: Good morning!" → acerto: elogio e próxima expressão; erro: "Quase! Vamos tentar mais uma vez. Escute como eu falo: Good morning!".

## IA conduzindo (Gemini via Worker)

- Modos `[AULA]` e `[FEEDBACK]` no prompt do Worker retornam JSON estruturado; a chave `GEMINI_API_KEY` permanece só no Worker, com auth Firebase e profissional aprovado preservados.
- A IA escolhe tema, expressão, explicação, exemplo e dificuldade a partir de idade (derivada de `birthDate`), nível, vocabulário aprendido, dificuldades recorrentes e histórico — sem diálogos pré-programados fingindo inteligência.
- Explicação predominantemente em português; expressões ensinadas no idioma-alvo (inglês/espanhol).

## Avaliação honesta da tentativa

O navegador entrega apenas a **transcrição** do reconhecimento de voz. Portanto:

- Não há nota de pronúncia inventada e não se afirma que o áudio foi "ouvido" pelo modelo (nenhum áudio é enviado ou armazenado).
- A comparação transcrição × expressão é uma **aproximação declarada na tela**, com vereditos: correta, parcialmente correta, ajuste de pronúncia (aproximação), incompleta, não compreendida e **não foi possível avaliar** (sem transcrição confiável → nova tentativa).
- Alternativa digitada existe para navegadores sem reconhecimento de voz/acessibilidade, com a mesma avaliação por aproximação.

## Progresso e segurança

- Persiste apenas o progresso de aprendizagem (expressões aprendidas, dificuldades, tentativas) em `localStorage`; conversa e áudio não são persistidos.
- Microfone só com consentimento do responsável na sessão; nenhuma gravação armazenada; não pede dados pessoais da criança; sem chaves no frontend.
- Catálogo de 273 atividades, missões, seis mascotes, módulos profissionais e identidade Saluve 2.0 preservados (nenhum arquivo dessas áreas foi alterado nesta correção).

## Arquivos

- `src/components/play/LanguageTutorCharacter.tsx` — personagem animado original.
- `src/components/play/LanguageConversationTutor.tsx` — experiência de aula (etapas e progresso visíveis, responsiva).
- `src/lib/languageLesson.ts` — modelo da aula, avaliação honesta e progresso.
- `src/lib/languageTutorService.ts` — plano de aula e feedback via Worker.
- `src/index.ts` (Worker) — prompt da Lumi com modos `[AULA]`/`[FEEDBACK]`.

## Roteiro de teste manual (prévia logada)

Para inglês e espanhol: explicação em PT → expressão → áudio (repetir/interromper) → pedido de repetição → consentimento → escuta → avaliação/correção/elogio → nova tentativa ou avanço. Registrar honestamente quando microfone/áudio do ambiente não puderem ser ouvidos por quem testa.
