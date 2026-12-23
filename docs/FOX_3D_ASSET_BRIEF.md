# Raposa Exploradora — especificação do modelo 3D oficial

## Objetivo
Produzir um personagem 3D de qualidade de jogo infantil, reconhecível como a Raposa Exploradora oficial do Saluve. Não aceitar montagem de primitivas geométricas, low-poly genérico, personagem humanoide ou simples imagem plana aplicada em volume.

## Referência visual obrigatória
Usar `public/assets/mascots/raposa_exploradora.png` como referência principal de identidade, cores, expressão, proporções, acessórios e silhueta.

## Direção artística
- Personagem completo, corpo inteiro, estilização 3D premium de animação infantil.
- Silhueta fofa e orgânica, cabeça expressiva, focinho de raposa legível, orelhas triangulares arredondadas e cauda grande e volumosa com ponta clara.
- Pelagem laranja com áreas creme, olhos grandes e expressivos, nariz e boca modelados, patas com volumes naturais.
- Lenço/acessório de exploradora conforme a arte oficial.
- Materiais PBR com textura de pelo estilizado e acabamento macio.
- Sem contornos pretos, sem aparência de plástico brilhante, sem peças flutuantes ou junções aparentes.

## Requisitos técnicos do GLB
- Arquivo: `public/assets/models/fox-explorer.glb`.
- Origem na base dos pés; frente voltada para +Z; eixo vertical +Y.
- Malha limpa, normais corretas e esqueleto articulado.
- Ossos nomeados: `Root`, `Hips`, `Spine`, `Head`, `Tail`, `Ear.L`, `Ear.R`, `LegFront.L`, `LegFront.R`, `LegBack.L`, `LegBack.R`.
- Animações: `Idle`, `Walk`, `Run`, `Jump`, `Celebrate`, `Sleep`.
- Exportar GLB com texturas incorporadas, transforms aplicados, sem câmeras/luzes desnecessárias.
- Alvo inicial: até 25 mil triângulos e texturas até 2048 px, otimizado para Android intermediário.

## Critérios de aceitação
1. Silhueta e rosto reconhecíveis como a Raposa oficial.
2. Aparência de personagem 3D acabado, não esferas/cones/cápsulas agrupados.
3. Boa aparência de frente e em três-quartos.
4. Seis animações sem deformações.
5. GLB abre no visualizador GLTF/Three.js e cabe no enquadramento do Saluve.
6. PNG oficial permanece como fallback. Nunca substituir a experiência 2D por modelo incompleto.

## Entrega obrigatória
Entregar o arquivo GLB real e imagens de prévia frontal e três-quartos. Não declarar concluído com renders, imagens 2D, código procedural ou instruções apenas.
