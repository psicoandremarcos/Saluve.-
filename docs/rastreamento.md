# Rastreamento estruturado e perfil funcional (Saluve Play)

## Separação obrigatória
1. **Instrumentos padronizados autorizados**: só entram com licença/autorização documentada, itens/escala fiéis, normas e correção oficiais. Nesta versão: nenhum (`INSTRUMENTOS_PADRONIZADOS_AUTORIZADOS = []`).
2. **Roteiros autorais não validados**: perguntas originais do Saluve para organizar observações. Não são instrumentos científicos, não têm validação psicométrica, normas, escore clínico ou ponto de corte e nunca geram diagnóstico. Nunca apresentar questionário criado por IA como instrumento validado.

## Roteiros (ordem)
TEA (comunicação social/flexibilidade), TDAH (atenção/atividade/impulsividade), TOD (oposição/irritabilidade), desenvolvimento global, aprendizagem escolar, comportamento/regulação, ansiedade, humor/autoestima. Cada um: objetivo, público, informante, período de referência, instruções, escala própria de múltipla escolha, 4 seções com perguntas numeradas por seção, leitura descritiva, limites e próximos passos.

## Fluxo
Paciente + informante + data → iniciar rascunho (autosave no Firestore via `saveScreening(ownerUid, ...)` e backup local) → responder por seção (avançar/voltar, progresso %, pendências clicáveis) → finalizar somente com 100% → relatório descritivo + imprimir/PDF → histórico estruturado com retomar rascunho/ver relatório. Registros e instrumentos legados são preservados abaixo do novo módulo. Privacidade: registros pertencem ao `ownerId` da sessão; payload estruturado versionado (`SALUVE_RASTREAMENTO_V1:`) em `observations` para compatibilidade com as regras atuais — migração futura para campos próprios exige atualizar tipos, serviço e `firestore.rules` juntos.

## Perfil funcional → Saluve Play (individualização)
Rastreamento **concluído** alimenta o perfil funcional individual: necessidades por domínio funcional (não por rótulo), pontos fortes e evidências. O Play trabalha com o que a criança precisa desenvolver: duas crianças com indicadores de TDAH podem ter atividades completamente diferentes (ex.: foco visual vs. esperar o sinal). Perfis mistos combinam vários rastreamentos mantendo o maior apoio por domínio. O plano adapta atividades, dificuldade, tempo, estímulos simultâneos, pistas e pausas; o **desempenho real** no Play (acertos, tempo, pistas usadas, abandonos) reajusta o plano e manda mais que o rastreamento inicial. Seis mascotes disponíveis. Painel profissional tem a palavra final sobre qualquer sugestão automática. A criança vê apenas mascote, missão, atividades e tempo — nunca hipóteses, rótulos, níveis de apoio ou evidências.

## Critérios de aceitação (homologação)
- [ ] TEA, TDAH e TOD primeiro; demais roteiros presentes, todos múltipla escolha sem texto livre principal.
- [ ] Perguntas numeradas por seção; progresso/percentual/pendências; avançar/voltar.
- [ ] Autosave de rascunho, retomar, não finalizar incompleto, finalizar com 100%.
- [ ] Resultado apenas descritivo; nenhum diagnóstico automático ou ponto de corte.
- [ ] Rótulo claro de roteiro autoral não validado; área separada de padronizados autorizados (vazia sem licença).
- [ ] Histórico, relatório e imprimir/PDF; legado preservado; ownerId/sessão respeitados.
- [ ] Perfil funcional só de rastreamento concluído; planos diferentes para necessidades diferentes com mesmo tema.
- [ ] Adaptação por desempenho real (dificuldade/tempo/estímulos/pistas/pausas); perfis mistos.
- [ ] Profissional com palavra final; criança sem ver hipóteses; seis mascotes.
- [ ] Testes (`npm test`), lint/typecheck e build verdes; verificação logado em prévia com paciente fictício.
- [ ] Sem publicação em produção antes de revisão/validação humana.
