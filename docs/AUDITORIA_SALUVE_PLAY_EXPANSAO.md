# Auditoria breve — Saluve Play (expansão)

Data: 27/12/2026. Escopo: antes das etapas de brinquedos, ambientes, catálogo, jogos, idiomas e missões. Sem redesign.

## Componentes e dados reaproveitados
- Mundo dos Mascotes: UniversalPetWorld.tsx, PetArtAssets.tsx, PetCommandPanel.tsx, FoxMiniGames.tsx (11 minijogos), SaluvePlayView.tsx.
- Estado: petWorldEngine.ts persistido em pets/{patientId} via firestoreService.ts (syncPetWorldDoc), localStorage como cache/fallback, selo de sincronização.
- Som: foxAudio.ts (WebAudio original). Identidade Saluve 2.0 (#123F46), seis mascotes com funcionalidades idênticas.

## Achado crítico: activities / activity_results
Busca no main por activity_results e activities: nenhum resultado em código nem em firestore.rules. As coleções citadas ainda não existem; hoje há missões da Ilha e mission_logs/pet_feeds.

Consequência: Etapas 3–6 exigem criar activities e activity_results (e possivelmente mission_assignments) e ampliar firestore.rules com validação e isolamento por ownerId. Conforme a regra da tarefa, as regras NÃO foram alteradas; aguarda autorização específica.

## Plano de reaproveitamento
- Catálogo: activities reutilizáveis (título, categoria, habilidade, dificuldade, faixa etária, tema, objetivo, instruções, conteúdo, perfil sensorial, condições-alvo, ativa).
- Missões por paciente referenciando activityId + parâmetros; várias missões da mesma atividade.
- Resultados: activity_results por execução (pontuação, tentativas, ajuda, duração, pontos, estrelas, situação, metadados), alimentando progresso e moedas/XP sem duplicar fonte.
- Jogos novos e idiomas como tipos de atividade, reusando FoxMiniGames e voz/comandos.

## Bloqueio atual
Modelo do Google AI Studio no limite diário (redefine em ~4h a partir de 27/12 00:57 -03), sem outro modelo selecionável; Enviar desabilitado por quota. Etapas de código pendentes até reset/outro modelo, além da autorização das regras.
