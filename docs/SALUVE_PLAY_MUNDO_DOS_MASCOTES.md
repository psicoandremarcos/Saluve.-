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

## 4. Persistência Real: Firestore vs `localStorage`

### Campos atualmente permitidos em `firestore.rules` (`pets/{patientId}`)
Sem alterar `firestore.rules`, o aplicativo sincroniza exclusivamente os campos permitidos na regra de `update`:

- `name`
- `species`
- `accessory` (acessório principal equipado, máx. 40 caracteres)
- `decoration` (papel de parede/decoração equipada, máx. 40 caracteres)
- `stage`
- `xp`
- `feedsCount`
- `missionsCompleted`
- `inventory` (itens de comida, limitado a até 12 chaves)
- `careStats` (`{ feeding, hygiene, rest, fun }`, inteiros/valores 0–100)
- `updatedAt` (timestamp do servidor)

### Diagnóstico do alerta `"1 error running the code"`
- A causa anterior era a gravação automática de `careStats` logo na montagem do componente, disparando atualização mesmo sem ação da criança.
- Mitigação implementada: `lastSyncedRef` é inicializado com o snapshot baseline de `careStats` ao montar, o callback `handleSyncCareStats` é memoizado com `useCallback` e eventuais respostas `permission-denied` (caso as regras implantadas remotamente ainda não incluam `careStats`) fazem fallback gracioso para estado local com **um único `console.warn`** por sessão, sem quebrar a experiência nem repetir erros no console.

### Campos mantidos em `localStorage` (por `patientId`) — **não gravados no Firestore**
Estes campos **não existem** na lista `hasOnly([...])` atual de `firestore.rules` e, por restrição explícita de não modificar `firestore.rules`, permanecem persistidos localmente por `patientId`:

- `coins` e `coinLedger` (saldo e extrato de moedas)
- `ownedShopIds` (itens comprados na Loja)
- `unlockedAchievements` (conquistas desbloqueadas)
- `equippedAccessories` e `outfit` (múltiplas camadas do Closet além de `accessory` único)
- `roomTheme` (tema do cômodo além de `decoration` único)
- `minigameStats` e `adaptiveDifficulty` (histórico e ajuste adaptativo dos 11 minijogos)
- `therapistSettings` (preferências de acessibilidade e baixo estímulo)
- `careCount`, `bathCount`, `feedCount`, `playCount`, `shopPurchases` e `lastInteractionAt`

---

## 5. Arquivos Principais do Módulo

- `src/lib/petWorldEngine.ts` — estado central, espécies, catálogo da Loja (27 itens), conquistas (8), níveis/crescimento (`computePetLevel`), dificuldade adaptativa e configurações do responsável/terapeuta.
- `src/lib/foxAudio.ts` — efeitos sonoros e vocalizações suaves respeitando mudo e volume efetivo.
- `src/components/play/PetArtAssets.tsx` — ilustrações SVG próprias (objetos, brinquedos, comidas e camadas).
- `src/components/play/PetCommandPanel.tsx` — painel de comandos pt-BR (voz + toque).
- `src/components/play/FoxMiniGames.tsx` — 3 minijogos originais preservados.
- `src/components/play/PetMiniGameHub.tsx` — central com os 11 minijogos adaptativos.
- `src/components/play/PetShopAndProgressPanel.tsx` — Loja (6 categorias), conquistas, extrato de moedas e Painel do Responsável/Terapeuta.
- `src/components/play/UniversalPetWorld.tsx` — renderização unificada dos 9 cômodos, física, emoções, cuidados e integração.
- `src/components/SaluvePlayView.tsx` — ponte segura com Firestore (`ownerId`), controle parental e `handleSyncCareStats` / `handleAddFoodToInventory`.

---

## 6. Pendências Explícitas (**PENDENTE**)

1. **Ampliação autorizada de `firestore.rules` (PENDENTE):** para sincronizar entre dispositivos os campos estendidos hoje salvos apenas em `localStorage` (`coins`, `coinLedger`, `ownedShopIds`, `unlockedAchievements`, `equippedAccessories`, `roomTheme`, `minigameStats`, `adaptiveDifficulty`, `therapistSettings`, `lastInteractionAt`, contadores de cuidado), é necessário aprovar e atualizar `firestore.rules` (e validar limites/tipos/LGPD).
2. **Deploy remoto de `firestore.rules` (PENDENTE):** confirmar se a instância remota do Firestore (`ai-studio-00310001-4a99-4660-ba34-a302c66dfd24`) já possui as regras publicadas contendo `careStats`. Enquanto não confirmado, o fallback local evita falhas em tela.
3. **Teste manual em dispositivos físicos Android/iOS (PENDENTE):** validar ergonomia real dos gestos de arremesso de bola, arraste contínuo da esponja/chuveirinho/comida, precisão do microfone/`speechSynthesis` em Safari iOS e Chrome Android, e conforto tátil em telas pequenas.
4. **Modo social / compartilhamento familiar (PENDENTE / fora de escopo por segurança):** não implementado deliberadamente até definição formal de controles do responsável e política LGPD.
5. **Publicação e sincronização GitHub (PENDENTE por instrução):** nenhuma publicação no AI Studio nem push/sync para o GitHub foram executados nesta entrega.
