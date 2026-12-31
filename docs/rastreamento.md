# Rastreamento estruturado e perfil funcional (Saluve Play)

## Separação obrigatória
1. **Instrumentos padronizados autorizados**: só entram com licença/autorização documentada, itens/escala fiéis, normas e correção oficiais. Nesta versão: nenhum (`INSTRUMENTOS_PADRONIZADOS_AUTORIZADOS = []`).
2. **Roteiros autorais não validados**: perguntas originais do Saluve para organizar observações. Não são instrumentos científicos, não têm validação psicométrica, normas, escore clínico ou ponto de corte e nunca geram diagnóstico. Nunca apresentar questionário criado por IA como instrumento validado.

## Roteiros (ordem)
TEA (comunicação social/flexibilidade), TDAH (atenção/atividade/impulsividade), TOD (oposição/irritabilidade), desenvolvimento global, aprendizagem escolar, comportamento/regulação, ansiedade, humor/autoestima. Cada um: objetivo, público, informante, período de referência, instruções, escala própria de múltipla escolha, 4 seções x 10 perguntas = 40 perguntas numeradas por seção, leitura descritiva, limites e próximos passos. Ampliação de 31/12/2026 (pedido do proprietário: 16 perguntas era pouco): as 16 perguntas originais foram preservadas nas mesmas posições/chaves (`.1`–`.4` de cada seção) e as novas entraram depois (`.5`–`.10`), para não reinterpretar respostas já salvas; registros antigos de 16 respostas continuam legíveis (rascunho antigo pode ser completado com as perguntas novas; finalizado antigo permanece finalizado). Payloads novos levam `perguntasVersao: 2`.

## Fluxo
Paciente + informante + data → iniciar rascunho (autosave no Firestore via `saveScreening(ownerUid, ...)` e backup local) → responder por seção (avançar/voltar, progresso %, pendências clicáveis) → finalizar somente com 100% → relatório descritivo + imprimir/PDF → histórico estruturado com retomar rascunho/ver relatório. Registros e instrumentos legados são preservados abaixo do novo módulo. Privacidade: registros pertencem ao `ownerId` da sessão; payload estruturado versionado (`SALUVE_RASTREAMENTO_V1:`) em `observations` para compatibilidade com as regras atuais (40 respostas cabem no limite de 3000 caracteres; `attentionPoints` guarda resumo compacto dentro do limite de 2000, e o relatório completo é regenerado das respostas) — migração futura para campos próprios exige atualizar tipos, serviço e `firestore.rules` juntos.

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

## Protocolo de Rastreamento Psicopedagógico (completo, clicável)
Além dos 8 roteiros temáticos de 40 perguntas, o catálogo inclui o **Protocolo de Rastreamento Psicopedagógico** enviado pelo proprietário em 31/12/2026, como roteiro completo separado. Identificação (I) vem do cadastro/fluxo — paciente, nascimento/idade, escola, ano/turma, responsável, data da avaliação e profissional — sem campo de texto livre novo; dado ausente aparece como “Não informado” no relatório. As **92 perguntas** das seções II–XI foram preservadas na ordem e redação enviadas, com as áreas de investigação de cada seção; observação psicopedagógica (XII, 10 itens) e conclusão (XIII, 4 itens) também são alternativas clicáveis. **Tudo é múltipla escolha/alternativa clicável**: perguntas de dificuldade usam Nunca/Às vezes/Frequentemente/Sempre/Não observado; perguntas de habilidade usam Sim, com autonomia/Com apoio/Ainda não/Não observado; histórico aberto virou faixas/categorias clicáveis (gestação/nascimento, idade de andar/falar, desfralde, antecedentes, avaliações anteriores e classe de medicação, sem nome de medicamento). Itens marcados como seleção múltipla aceitam uma ou mais alternativas. Conclusão é seleção do profissional (dificuldades, potencialidades, hipóteses para investigação e encaminhamentos), sem diagnóstico automático, escore ou ponto de corte, com a observação técnica do protocolo no relatório.

Persistência do protocolo e dos roteiros: payload completo versionado em `structuredPayload` (limite explícito de 60.000 caracteres em tipo, serviço e `firestore.rules`; acima do limite o salvamento é recusado com aviso, sem truncamento silencioso). `observations` guarda ponteiro compatível e `attentionPoints` o resumo compacto; registros antigos só em `observations` continuam legíveis e edição legada não apaga `structuredPayload`. As regras novas precisam ser publicadas junto com o código antes do uso em produção.

## Autopreenchimento a partir da anamnese

Ao iniciar o Protocolo para um paciente, o Saluve carrega a anamnese
estruturada mais recente desse paciente (coleção `anamneses`, já filtrada
por profissional/pacientes acessíveis no carregamento) e autopreenche as
alternativas equivalentes quando há correspondência segura e explícita
(`src/lib/anamneseProtocolo.ts`). Itens autopreenchidos recebem o selo
“da anamnese”, contam no progresso e podem ser alterados livremente;
editar o protocolo nunca altera a anamnese original. A fonte/data fica
registrada no payload e citada no relatório.

Reaproveitados (exemplos): intercorrências de gestação/nascimento e
prematuridade, autonomia/higiene, antecedentes familiares, acompanhamentos,
atenção/planejamento/flexibilidade (invertendo a polaridade habilidade →
dificuldade), agitação, impulsividade, ansiedade, frustração, compreensão
de instruções, leitura/escrita/matemática escolares, memória, coordenação
motora, sensibilidades sensoriais, seletividade alimentar, sono, adaptação
escolar, atenção/autonomia observadas e, na conclusão, dificuldades
percebidas, pontos fortes e áreas prioritárias da anamnese.

Ficam manuais por falta de correspondência segura: faixas ambíguas
(andar “após 18 meses”, fala “13 a 24 meses”), classe de medicação quando a
anamnese só diz que há prescrição, respostas “Outro”, textos livres e
qualquer item sem equivalente direto. Sem anamnese, o protocolo abre em
branco normalmente.

## Relatório resumido

Tanto o Protocolo completo quanto os roteiros temáticos de 40 perguntas
entram no relatório de forma resumida, por seção/área: principais sinais
assinalados, habilidades/potencialidades, itens não observados/sem
informação, observação resumida e conclusão selecionada, com a observação
técnica. O relatório não lista integralmente as 40 ou 106 perguntas; as
respostas completas continuam salvas no registro/rascunho/histórico para
consulta interna. A síntese é determinística a partir das alternativas,
em linguagem de rastreamento (“foram relatados/observados sinais em…”),
sem diagnóstico, escore ou ponto de corte. O resumo armazenado em
`attentionPoints` reduz os achados por seção até caber no limite, sem
cortar texto no meio.

Payload técnico interno (`SALUVE_RASTREAMENTO_V1:`/JSON) é apenas persistência para retomar rascunho e regenerar o resumo: ele nunca deve aparecer no histórico, na edição legada, em relatório, impressão/PDF ou documento. Registros estruturados mostram só o resumo legível de `attentionPoints`; observações humanas de registros manuais legados continuam visíveis. Editar pela tela legada preserva `observations`/`structuredPayload` originais.
