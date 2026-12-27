# Saluve Play — Mundo dos Mascotes

Documento técnico de status real (sem maquiagem) das Etapas 1 a 7 do ambiente **Mundo dos Mascotes** integrado ao Saluve Play, mantendo a identidade **Saluve 2.0** (`#123F46` e cores vivas saturadas), isolamento por `ownerId`, conformidade LGPD e compatibilidade total com `firestore.rules` (sem alterações em regras remotas).

---

## 1. Visão Geral e Princípios

- **6 mascotes oficiais padronizados:** `fox` (Raposa Exploradora), `turtle` (Tartaruga Guardiã), `bird` (Bem-te-vi da Ilha), `capybara` (Capivara Acolhedora), `hedgehog` (Ouriço Atento) e `rabbit` (Coelho Saltitante).
- **Paridade funcional absoluta:** todas as 6 espécies compartilham exatamente os mesmos 9 cômodos, objetos interativos, brinquedos, comandos, 11 minijogos, loja, conquistas, progressão e painel do responsável/terapeuta. Apenas aparência, expressões, personalidade, movimento e vocalização variam.
- **Troca sem perda:** o estado pertence ao `patientId` (companheiro), não à espécie. Trocar de mascote preserva moedas, XP, nível, inventário, acessórios, roupas, conquistas, estatísticas e ajustes terapêuticos.
- **Segurança infantil e clínica:** zero emojis como mascote/objeto, zero punição/morte, zero compras reais, zero anúncios, zero apostas, zero chat aberto e zero coleta de novos dados pessoais (PII).

---

## 2. Matriz de Status (Etapas 1 a 7)

| Etapa | Escopo | Status | Observações reais |
|---|---|---|---|
| **Etapa 1** | Núcleo compartilhado e 6 espécies padronizadas (`petWorldEngine.ts`, `UniversalPetWorld.tsx`) | **Implementado** | Motor único por `patientId`, 6 perfis em `SPECIES_PROFILES`, identidade Saluve 2.0 preservada. |
| **Etapa 2** | Cuidados reais sem botões mágicos (`kitchen`, `bathroom`, `bedroom`, `health`) | **Implementado** | Alimentação por arraste na Cozinha, banho com esponja + chuveirinho por arraste (sem botão `"Limpar"`), sono/luz/cobertor no Quarto, cuidados lúdicos sem punição em Saúde. |
| **Etapa 3** | Mundo físico e inventário recolhido (`PetArtAssets.tsx`, `UniversalPetWorld.tsx`) | **Implementado** | Brinquedos SVG próprios com física por pointer/touch + mouse (arremesso de bola, busca e devolução pelo mascote, cesta, travesseiro, corda, blocos, brinquedo sonoro, borboleta, caixa misteriosa). Inventário recolhível em gaveta discreta. |
| **Etapa 4** | Ambientes completos (9 cômodos, Floresta e Closet em camadas) | **Implementado** | 9 cômodos: **Sala** (`living`), **Cozinha** (`kitchen`), **Banheiro** (`bathroom`), **Quarto** (`bedroom`), **Saúde** (`health`), **Closet** (`closet`), **Floresta** (`forest`), **Jogos** (`gameroom`) e **Loja** (`shop`). Closet com acessórios/roupas em camadas sobre o mascote e descobertas naturais/lago na Floresta. |
| **Etapa 5** | Voz, comandos em português, emoções e vocalizações (`PetCommandPanel.tsx`, `foxAudio.ts`) | **Implementado** | 13 comandos pt-BR (com reconhecimento de voz quando suportado pelo navegador + síntese de voz/áudio suave respeitando mudo e volume), estados emocionais mapeados (`PetEmotionMood`: `happy`, `curious`, `affectionate`, `surprised`, `calm`, `sleepy`, `sad`, `frustrated`, `excited`, `scared`, `hungry`, `dirty`, `sick`, `playful`). |
| **Etapa 6** | Progressão: minijogos adaptativos, economia, Loja, conquistas, crescimento e painel do responsável/terapeuta (`PetMiniGameHub.tsx`, `PetShopAndProgressPanel.tsx`) | **Implementado** | 11 minijogos jogáveis (3 originais + 8 novos adaptativos), Loja com 27 itens em 6 categorias (`food`, `toy`, `accessory`, `outfit`, `decor`, `special`) com débito real de moedas, 8 conquistas com recompensas, extrato de moedas (`coinLedger`), crescimento visual gradual por XP/nível (`growthScale` `0.90 → 1.12`) e painel do responsável/terapeuta (reduzir sons, reduzir animações, baixo estímulo, instruções curtas, volume, modo de dificuldade e resumo sem PII). |
| **Etapa 7** | Padronização, auditoria técnica e documentação | **Implementado (parcial — ver pendências)** | Auditoria automatizada confirmou 0 emojis (`\p{Extended_Pictographic}`), 0 botões `"Limpar"`, 0 `console.error` nos módulos do Play, `tsc --noEmit` e `vite build` aprovados e alvos de toque mínimos (`>= 44px`) nos controles do topo. Testes físicos em dispositivos reais e ampliação de `firestore.rules` permanecem **PENDENTES**. |

---

## 3. Minijogos na Sala de Jogos (`PetMiniGameHub.tsx`)

Todos integrados ao estado central (`coins`, `xp`, diversão, bem-estar, `minigameStats` e dificuldade adaptativa/manual `Auto` / `Fácil` / `Médio` / `Desafiador`), sempre com reforço positivo:

- **3 jogos preservados (`FoxMiniGames.tsx`):**
  1. `stars` — Caça às Estrelas (coordenação/toque em alvos em movimento)
  2. `memory_seq` — Sequência de Cores/Sons (memória sequencial)
  3. `languages` — Idiomas / Palavras (vocabulário lúdico)
- **8 novos jogos adaptativos em SVG (`PetMiniGameHub.tsx`):**
  4. `memory_pairs` — Memória (pares)
  5. `association` — Associação (figura ↔ palavra/objeto)
  6. `colors` — Cores
  7. `shapes` — Formas
  8. `odd_one_out` — Atenção (encontre o diferente)
  9. `logic` — Lógica (padrões)
  10. `counting` — Contagem
  11. `problem_solving` — Resolução de problemas simples

---

## 4. Persistência Real: Firestore (fonte principal) + `localStorage` (cache offline)

### Arquitetura adotada (`pets/{patientId}`)
- **Fonte principal (nuvem):** documento `pets/{patientId}` no Firestore (projeto `quadratic-infinity-zskhn`, banco `ai-studio-00310001-4a99-4660-ba34-a302c66dfd24`), com isolamento estrito por `ownerId`, autenticação verificada e aprovação profissional.
- **Cache/fallback offline (`localStorage`):** chaves `saluve_pet_world_v2_{patientId}` e fila `saluve_pet_world_dirty_v2_{patientId}` mantêm o jogo responsivo e salvam alterações offline automaticamente, reenviando ao reconectar (`online`).
- **Hidratação e migração sem perda:** na abertura do Mundo dos Mascotes, o app lê `pets/{patientId}` no Firestore (`getPetByPatientId`). Sem alterações offline pendentes e com remoto `>=` local, **Firestore vence**. Havendo cache local mais recente ou primeira migração sem campos estendidos remotos, os estados são mesclados sem regressão de progresso (`ownedShopIds`, `unlockedAchievements`, `discoveredForest`, `xpBonus`, contadores de cuidado e `minigameStats`/`minigameProgress`) e a mescla sobe para a nuvem.
- **Escrita eficiente:** debounce de `2s` disparado apenas quando a assinatura dos campos persistidos (`buildWorldSyncSignature`) realmente muda (ignora ticks ociosos sem alteração real).
- **Indicador discreto de sincronização:** exibido na barra superior do Mundo dos Mascotes (`Salvo na nuvem` / `Salvando…` / `Offline — salvo neste aparelho`).
- **Erros tratados sem ruído:** `syncPetWorldDoc` e `getPetByPatientId` nunca emitem `console.error` em falhas offline ou de permissão; o app mantém o cache local com fila de reenvio e registra no máximo um `console.warn` por sessão em caso de `permission-denied`.

### Campos permitidos em `firestore.rules` (`pets/{patientId}`)
Todos os campos originais foram preservados (`ownerId`, `patientId`, `name`, `species`, `accessory`, `decoration`, `stage`, `xp`, `feedsCount`, `missionsCompleted`, `inventory`, `careStats`, `createdAt`, `updatedAt`). Foram adicionados os campos estendidos opcionais com validação estrita:

- **Estado e necessidades (0–100):** `worldVersion` (`== 2`), `needs` (exatamente 7 chaves: `hunger`, `hygiene`, `health`, `energy`, `fun`, `wellbeing`, `bladder`), `mood` (allowlist de 14 emoções), `currentRoom` (allowlist de 9 cômodos).
- **Economia e progressão:** `coins` (`0–10.000.000`), `xpBonus` (`0–1.000.000`), `ownedShopIds` (lista até 80 strings), `unlockedAchievements` (lista até 40 strings), `coinLedger` (lista até 25 mapas com validação estrutural do item `[0]`: `id`, `at`, `delta`, `reason`).
- **Ambiente e cuidados:** `poopPresent`, `poopSpot` (`x`/`y` `0–100`), `condition` (`null` ou `cold`/`sneeze`/`tired`/`tummy`), `conditionRecovery` (`0–100`), `lightOn`, `pillowPlaced`, `blanketOn`, `isSleeping`, `soapCoverage` (`0–100`), `rinseCoverage` (`0–100`), `discoveredForest` (lista até 8 strings).
- **Personalização:** `outfit` (exatamente 7 chaves string `<= 32` chars: `hat`, `glasses`, `neck`, `outfit`, `shoes`, `wallpaper`, `roomDecor`), `roomTheme` (string `<= 40` chars).
- **Minijogos e histórico curto:** `minigameProgress` (exatamente 5 números `0–1.000.000`), `minigameStats` (mapa até 20 entradas — validação de tipo + tamanho pois chaves de jogo são dinâmicas), `adaptiveDifficulty` (`facil`/`medio`/`desafiador`), `shortHistory` (lista até 15 mapas com validação estrutural do item `[0]`: `id`, `at`, `room`, `text`).
- **Contadores e acessibilidade/terapeuta:** `careCount`, `bathCount`, `feedCount`, `playCount`, `shopPurchases` (`0–1.000.000`), `voiceReplyEnabled`, `soundVolume` (`0–1`), `soundMuted`, `reducedMotion`, `therapistSettings` (exatamente 6 chaves: 4 booleans + `difficultyMode` + `manualDifficulty`).
- **Timestamps numéricos (ms):** `lastTickAt`, `lastInteractionAt`, `lastMealAt` (`0–9.999.999.999.999`), `mealsSinceToilet` (`0–1000`).

> **Nota técnica sobre limites do Firestore Rules:** regras de segurança do Firestore não suportam iteração sobre todos os itens de listas ou todas as chaves dinâmicas de mapas. Por isso, `coinLedger` e `shortHistory` validam tipo + limite de tamanho + schema completo de `[0]`, e `minigameStats` valida tipo + limite de `20` chaves (a sanitização completa de todas as entradas também é garantida no cliente em `extractPetWorldFirestorePayload`).

---

## 5. Arquivos Principais do Módulo

- `firestore.rules` e `firebase-blueprint.json` — regras estritas de `pets/{patientId}` (demais coleções inalteradas) e blueprint sincronizado.
- `src/types/saluve.ts` — interface `SaluvePetWorldPayload` e campos estendidos opcionais em `SaluvePet`.
- `src/lib/petWorldEngine.ts` — estado central, espécies, catálogo da Loja (27 itens), conquistas (8), níveis/crescimento (`computePetLevel`), sanitização, assinatura de diff, mescla não regressiva e fila offline.
- `src/lib/firestoreService.ts` — `getPetByPatientId` e `syncPetWorldDoc` silenciosos (sem `console.error` em offline/permissão).
- `src/lib/foxAudio.ts` — efeitos sonoros e vocalizações suaves respeitando mudo e volume efetivo.
- `src/components/play/PetArtAssets.tsx` — ilustrações SVG próprias (objetos, brinquedos, comidas e camadas).
- `src/components/play/PetCommandPanel.tsx` — painel de comandos pt-BR (voz + toque).
- `src/components/play/FoxMiniGames.tsx` — 3 minijogos originais preservados.
- `src/components/play/PetMiniGameHub.tsx` — central com os 11 minijogos adaptativos.
- `src/components/play/PetShopAndProgressPanel.tsx` — Loja (6 categorias), conquistas, extrato de moedas e Painel do Responsável/Terapeuta.
- `src/components/play/UniversalPetWorld.tsx` — renderização unificada dos 9 cômodos, física, emoções, cuidados, hidratação Firestore-first e indicador de sincronização.
- `src/components/SaluvePlayView.tsx` — ponte segura com Firestore (`ownerId`), controle parental e callbacks de leitura/escrita do mundo.

---

## 6. Pendências Explícitas (**PENDENTE**)

1. **Testes manuais em dispositivos físicos Android/iOS (PENDENTE):** validar ergonomia real dos gestos de arremesso de bola, arraste contínuo da esponja/chuveirinho/comida, precisão do microfone/`speechSynthesis` em Safari iOS e Chrome Android, e conforto tátil em telas pequenas.
2. **Revisão contínua de segurança de `firestore.rules` (recomendada antes de uso amplo):** as regras ampliadas de `pets/{patientId}` foram validadas por `@firebase/eslint-plugin-security-rules` e publicadas via deploy no ambiente Firebase configurado (`quadratic-infinity-zskhn` / `ai-studio-00310001-4a99-4660-ba34-a302c66dfd24`). Recomenda-se revisar periodicamente limites e permissões antes de abrir o app a mais profissionais.
3. **Modo social / compartilhamento familiar (PENDENTE / fora de escopo por segurança):** não implementado deliberadamente até definição formal de controles do responsável e política LGPD.
4. **Publicação e sincronização GitHub (PENDENTE por instrução):** nenhuma publicação no AI Studio nem push/sync para o GitHub foram executados nesta entrega.
