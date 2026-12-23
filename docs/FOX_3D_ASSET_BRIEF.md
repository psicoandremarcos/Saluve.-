# Raposa Exploradora — especificação do modelo 3D oficial

## Objetivo
Produzir um personagem 3D de qualidade de jogo infantil, reconhecível como a Raposa Exploradora oficial do Saluve. Não aceitar montagem de primitivas geométricas, low-poly genérico, personagem humanoide ou simples imagem plana aplicada em volume.

## Referência visual obrigatória
Usar `public/assets/mascots/raposa_exploradora.png` como referência principal de identidade, cores, expressão, proporções, acessórios e silhueta. Preservar a personalidade do desenho original; não inventar outro mascote.

## Direção artística
- Personagem completo, corpo inteiro, estilização 3D premium de animação infantil.
- Silhueta fofa e orgânica, cabeça expressiva, focinho de raposa legível, orelhas triangulares arredondadas e cauda grande e volumosa com ponta clara.
- Pelagem laranja com áreas creme, olhos grandes e expressivos, nariz e boca modelados, patas com volumes naturais.
- Lenço/acessório de exploradora conforme a arte oficial.
- Materiais PBR com textura de pelo estilizado (não precisa simular fios individuais), variação suave de cor e acabamento macio.
- Sem contornos pretos, sem aparência de brinquedo de plástico brilhante, sem peças flutuantes ou junções aparentes.

## Requisitos técnicos do GLB
- Arquivo final: `public/assets/models/fox-explorer.glb`.
- Escala realista e pivô/origem na base dos pés.
- Orientação frontal voltada para +Z; eixo vertical +Y.
- Malha limpa, normais corretas, sem partes internas desnecessárias.
- Esqueleto articulado com nomes estáveis: `Root`, `Hips`, `Spine`, `Head`, `Tail`, `Ear.L`, `Ear.R`, `LegFront.L`, `LegFront.R`, `LegBack.L`, `LegBack.R`.
- Incluir animações nomeadas: `Idle`, `Walk`, `Run`, `Jump`, `Celebrate`, `Sleep`. Animações em loop quando apropriado.
- Exportar glTF Binary (.glb), incorporar texturas, aplicar transforms, sem câmeras ou luzes desnecessárias.
- Alvo inicial: até 25 mil triângulos e texturas até 2048 px; otimizar para Android intermediário.

## Critérios de aceitação
1. A silhueta e o rosto devem ser claramente reconhecíveis como a Raposa oficial.
2. O modelo deve parecer um personagem 3D acabado, não esferas/cones/cápsulas agrupados.
3. Deve permanecer visualmente agradável em vista frontal e três-quartos.
4. Todas as seis animações devem existir e não desmontar/deformar o corpo.
5. O arquivo deve abrir no visualizador GLTF/Three.js sem erros e caber no enquadramento do Saluve.
6. O PNG oficial continua como fallback. Nunca substituir a experiência 2D por um modelo incompleto.

## Integração
O visualizador React em `src/components/play/Fox3DPrototype.tsx` já carrega esse caminho GLB, centraliza e escala o modelo, e seleciona animações pelos nomes. O fallback permanece a ilustração oficial enquanto o GLB não estiver presente ou falhar no carregamento.

## Entrega obrigatória
Entregar o arquivo GLB real e uma imagem de prévia renderizada (frente e três-quartos). Não declarar concluído com apenas renders, imagens 2D, código procedural ou instruções.
