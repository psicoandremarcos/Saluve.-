# Saluve Play — catálogo com mais de 230 atividades e missões contínuas

## O que foi implementado
- **252 atividades novas** (`src/lib/playActivityExpansion.ts`): 36 por categoria nas 7 categorias existentes, somadas às 21 legadas = **273 atividades** (39 por categoria). Conteúdo concreto por bancos parametrizados (sílabas, números, formas/cores, objetos de memória, palavras, emoções), 12 temas por categoria, dificuldade gradual (fácil/médio/desafiador), faixa etária, objetivo, instruções, 3 rodadas jogáveis, feedback, critérios de conclusão e tags de habilidade.
- **10 mecânicas** ligadas aos motores existentes via `content.mechanic` → `resolveGameKind`: tocar/selecionar, arrastar/soltar (quebra-cabeça), associar pares, ordenar sequência, completar padrão, montar palavra, memória, classificar, contar/montar e história guiada. Não é tudo múltipla escolha.
- **Persistência/seed idempotente** (`ensureSeedCatalog`): ao abrir o catálogo ou as missões, os modelos ainda não cadastrados do profissional são gravados em `activities` (ownerId, lotes de até 400, IDs determinísticos, sem duplicar por `sourceTemplateId`). Modelos-semente não são contados como cadastrados; a contagem exibida vem dos documentos persistidos. `listActivities` passou de 150 para 1000.
- **Missões contínuas automáticas** (`src/lib/continuousMissions.ts` + `ensureContinuousMissions`): repõe lote ativo de 6 em `mission_assignments` ao abrir as missões/refresh, sem limite total, sem duplicar ativa, sem repetir a última concluída, dificuldade conforme desempenho recente (`activity_results`), idade, equilíbrio de categorias e reforço de categorias com menor acerto. Ao esgotar o catálogo, inicia novo ciclo (`notes: auto:missao-continua:ciclo-N`) — a criança nunca chega ao fim definitivo.
- **Resultados/profissional**: fluxo existente preservado — conclusão grava `activity_results` e atualiza `mission_assignments`, visíveis no painel do profissional.
- **Mascotes**: nenhuma alteração/remocão; as seis mascotes e o UniversalPetWorld (closet, emoções, brincadeiras, cozinha, floresta, recompensas, evolução) foram preservados.
- **Segurança**: nenhuma regra enfraquecida; novos campos vivem dentro de `content` (mapa já permitido), isolamento por `ownerId` mantido, sem secrets, sem publicidade/compras/punição para a criança.

## Verificação
```bash
node scripts/verify-play-catalog.mjs   # contagem, categorias, mecânicas, conteúdo, missões/ciclo
npx tsc --noEmit
npm run build
```
Saída da verificação: total 273; 39 por categoria; mecânicas entre 24 e 27 atividades cada (10 tipos) + 21 legadas; títulos únicos 273; missões repõem 6, não duplicam ativa, não repetem a última e geram novo ciclo de 6 após esgotar o catálogo (`VERIFY_PLAY_OK`).

## Pendências explícitas
- Validação em ambiente logado (Firestore real do profissional) depende de login: após o merge/deploy, abrir Saluve Play > Catálogo deve mostrar 273 cadastradas e as missões devem ser repostas automaticamente.
- Sons/imagens dedicados por atividade nova não foram adicionados; usam-se os recursos visuais/sonoros existentes dos motores e das mascotes.
