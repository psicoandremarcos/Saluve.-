# Saluve Play — especificação de mundo, objetos e economia (base Pou)

Status: especificação de produto para implementação incremental na branch `feature/saluve-play-pou-world-economy`. Não é ainda implementação nem autorização de deploy.

## 1. Princípio de experiência

Saluve Play deve oferecer a sensação de cuidar de um companheiro virtual em um mundo vivo, inspirado no ciclo de cuidado e nos cômodos de jogos de mascote como Pou, sem copiar personagens, arte, interface ou identidade visual de terceiros.

A criança deve reconhecer o ambiente e o objeto da ação. Não basta apresentar um botão com o verbo da tarefa: cada comando precisa de um objeto manipulável, visível e coerente com a cena. A raposa precisa reagir fisicamente ao que a criança faz.

## 2. Ambientes — cada cômodo tem uma função

A base atual já declara `bedroom`, `kitchen`, `bathroom`, `playroom`, `closet` e `habitat` em `PetRoomId`, com cenários em `FOX_ROOMS` e navegação em `FoxPetHome`. O trabalho é aprofundar a interação de cada sala, não criar outra navegação paralela.

| Ambiente | Objetos que devem aparecer | Ações concretas |
|---|---|---|
| Cozinha | geladeira/armário, frutas, tigela, prato, copo e jarra | abrir, escolher alimento, arrastar até a tigela/boca, servir água, observar mastigação e reação |
| Banheiro | chuveirinho, torneira, sabonete em barra ou frasco, esponja, espuma, toalha e pente/escova | molhar, pegar sabonete, ensaboar áreas do corpo com espuma, enxaguar, secar e pentear |
| Sala de brincadeiras | caixa de brinquedos, bola, graveto, folha, bolhas e cesto | escolher o objeto específico, arrastar/arremessar, acompanhar a busca, receber o objeto e repetir |
| Quarto | cama, travesseiro, cobertor, luminária e despertador | conduzir a mascote até a cama, cobrir, apagar/acender a luz e acordar suavemente |
| Guarda-roupa/closet | cabideiro, espelho, gavetas, roupas, chapéus, lenços, calçados e acessórios | abrir armário, escolher peça, vestir/retirar, girar para conferir e salvar combinação |
| Habitat/floresta | trilha, toca, jardim, riacho, pedras, folhas e gravetos | caminhar, farejar, coletar objetos da natureza, explorar e levar itens para brincar |

## 3. Objeto específico por comando

Os objetos não podem ser intercambiáveis nem apenas ícones genéricos.

- **Pegar graveto:** o graveto aparece no cenário, a criança toca/arrasta para pegá-lo; a raposa corre até o local em que foi lançado, abaixa o focinho, pega o graveto e retorna.
- **Pegar bola:** a bola deve ser um modelo próprio, redondo e rolável; ao ser lançada, segue trajetória/rolagem e a raposa acompanha, captura e devolve.
- **Passar sabão:** a criança seleciona o sabonete ou frasco, o objeto fica na mão/pata ou no cursor e produz espuma ao esfregar a pelagem. A espuma deve permanecer até o enxágue.
- **Enxaguar:** usar chuveirinho/torneira e jatos de água que removem espuma progressivamente.
- **Secar:** usar toalha visível, com movimento de fricção e mudança de pelagem molhada para seca.
- **Alimentar:** escolher o alimento real no inventário/cozinha, arrastar até a tigela ou boca; consumir uma unidade do estoque.
- **Vestir:** selecionar uma peça de roupa específica no guarda-roupa; a peça é aplicada ao corpo na posição correta, não armazenada como acessório genérico.

Cada interação deve ter estados de início, progresso, conclusão, feedback visual/sonoro e reação corporal correspondente. A ação só conclui quando o objeto e o gesto corretos forem usados.

## 4. Moedas e progressão

O ciclo principal passa a ser:

1. A criança realiza uma missão educativa ou tarefa de cuidado.
2. A missão registra desempenho e nível de ajuda como já ocorre.
3. Ao concluir, recebe XP **e moedas** em quantidade definida pela missão/dificuldade.
4. As moedas ficam no saldo persistente daquela mascote/criança.
5. A criança entra na loja/cozinha/guarda-roupa e troca moedas por alimentos, roupas, acessórios, brinquedos e decoração.
6. Itens comprados passam a pertencer ao inventário; vestir/usar não deve cobrar novamente.

A moeda deve ser própria do jogo (nome/ícone a definir visualmente), sem qualquer valor monetário real, compra com dinheiro, publicidade ou mecânica de aposta.

### Regras de economia

- Recompensa sugerida inicial: missão concluída = 10 moedas; dificuldade moderada = 15; desafio = 20. Ajustar por balanceamento e duração, não pela velocidade.
- A mesma conclusão não pode creditar moedas duas vezes. Cada recompensa precisa de um identificador idempotente ligado ao registro da missão.
- Tentativas, erros ou necessidade de ajuda não retiram moedas nem geram punição. A criança pode receber apoio e concluir.
- Não criar perda de moedas por fome, sono, higiene, inatividade ou erro.
- Itens gratuitos iniciais garantem que a experiência funcione sem grind.
- Preços devem ser claros e sempre mostrar saldo antes/depois.
- Moedas, inventário e itens pertencem ao `patientId` dentro do `ownerId` do profissional; nunca compartilhar entre prontuários.
- Compras e recompensas devem ter histórico (ledger) com tipo, item/missão, quantidade, saldo resultante e timestamp.
- Não confiar no saldo calculado apenas no navegador. A concessão e o débito devem ser atômicos e protegidos contra repetição/manipulação; preferir operação validada no Worker/servidor ou transação com regras estritas antes de habilitar a loja.

## 5. Loja e inventários

Separar claramente:
- **Alimentos:** maçã, banana, morango, cenoura, melão, sementes e futuras opções.
- **Roupas:** camiseta/colete, capa, poncho, pijama, calçados e conjuntos.
- **Acessórios:** lenço, chapéu, laço, broche, óculos etc.
- **Brinquedos:** bola, graveto, folha, bolhas e outros objetos de brincar.
- **Decoração:** cama, tapete, luminária, papel de parede, móveis e enfeites.

Cada item precisa de ID estável, categoria, nome, descrição, imagem/modelo, preço em moedas, requisitos opcionais e estado owned/equipped. Roupa/acessório equipado não deve ser confundido com a espécie da mascote. Os brinquedos comprados liberam os objetos correspondentes no cômodo.

## 6. Missões e ambientes

As dez missões educativas existentes podem continuar como trilha de aprendizagem, mas devem conectar a recompensa ao mundo: depois da missão, moedas aparecem no contador e a criança escolhe em que gastar. As missões de ação concreta devem ser minijogos independentes com objetos 3D/2D específicos, não perguntas de múltipla escolha disfarçadas.

Exemplos:
- coordenação motora/planejamento: escolher graveto, lançar e acompanhar a busca;
- atenção visual: localizar uma bola específica entre objetos do cenário e entregar à raposa;
- sequência funcional: selecionar sabonete → ensaboar → enxaguar → secar;
- linguagem: nomear/identificar o objeto real antes de usá-lo;
- funções executivas: escolher a ordem dos utensílios e completar a rotina.

As metas terapêuticas e os dados profissionais (tentativas, acertos, erros, duração, promptLevel) continuam registrados separadamente da moeda. Recompensa lúdica nunca substitui o registro clínico.

## 7. Arquitetura incremental e proteção de dados

A base atual já tem `SaluvePet`, `inventory`, `MissionLog`, `PetLocalPrefs`, `PetRoomId`, `FOX_ROOMS`, `FoxCareOverlay`, `FoxMiniGames` e `FoxPetHome`. Evitar reescrever o módulo. Evoluir em etapas compatíveis:

1. Mapear os cômodos e seus objetos interativos, com IDs e estados.
2. Definir catálogo da loja e inventários separados por categoria.
3. Projetar saldo de moedas + ledger e mecanismo idempotente de crédito/débito.
4. Implementar primeiro a loja e a recompensa em ambiente de teste, sem mexer em regras de produção até validar a estratégia de segurança.
5. Transformar banho e busca de brinquedos em interações de objetos específicos e testáveis.
6. Ligar roupas e acessórios ao rig/mascote com pontos de encaixe por espécie.
7. Testar em celular, acessibilidade, modo calmo e persistência entre sessões.

**Não fazer:** alterar Firestore rules ou dados clínicos por conveniência; conceder moeda diretamente por estado local; usar apenas emoji/ícone como substituto do objeto; punir a criança; publicar a experiência ou trocar os assets de produção sem revisão.

## 8. Critérios de aceite

- Cada cômodo tem identidade visual e objetos reconhecíveis.
- Cada comando usa o objeto específico correspondente.
- O objeto reage ao toque/arrasto e a mascote executa a ação coerente.
- Moedas são persistentes, idempotentes e isoladas por criança/profissional.
- A loja desconta o preço uma única vez e registra a compra.
- Itens comprados continuam disponíveis após recarregar e trocar de dispositivo.
- O saldo e a loja não dependem de localStorage como fonte de verdade.
- Nenhuma alteração interfere em autenticação, isolamento por ownerId, LGPD, prontuário ou módulos clínicos.
- Nenhum código ou asset desta branch é publicado em produção sem validação.
