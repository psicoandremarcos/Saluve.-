# Integração — Tutor de idiomas + Saluve Play

Branch `feature/integracao-tutor-saluve-play` criada da `main` atual (tutor do PR #24, merge `6a29586`) com merge `--no-ff` de `feature/saluve-play-230-atividades` (PR #25). Sem conflitos: os PRs não compartilham arquivos.

Preservado: tutor Gemini no Worker (`/api/language/chat`, `GEMINI_API_KEY` só no backend, auth Firebase, profissional aprovado, idade via `birthDate`) dentro do Saluve Play; 273 atividades, 10 mecânicas, seed idempotente, missões contínuas persistidas; seis mascotes, acompanhamento e módulos profissionais, identidade Saluve 2.0.

Ajustes: TTS iniciar/interromper/ouvir de novo com velocidade por idade; alternância Digitar/Falar com feedback visual; fala só com autorização do responsável; sem armazenar áudio nem persistir conversas; sem avaliação de pronúncia por transcrição.

Verificação: `verify-play-catalog` → `VERIFY_PLAY_OK` (273); `tsc --noEmit` exit 0; `npm run build` exit 0. Não mergear na `main` nem publicar em produção antes da validação do André.
