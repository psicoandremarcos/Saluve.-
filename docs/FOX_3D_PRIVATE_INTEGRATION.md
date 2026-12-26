# Integração privada da Raposa Exploradora 3D

O visualizador usa o GLB consolidado `raposa_exploradora_all_animations.glb` do repositório privado Hugging Face. O arquivo não deve ser copiado para `public/` nem exposto por URL pública.

## Publicação do ativo

1. Criar um bucket R2 privado chamado `saluve-fox-assets`.
2. Enviar o GLB consolidado para a chave `fox/raposa_exploradora.glb`.
3. Configurar o secret `FIREBASE_API_KEY` no Worker com a chave Web do projeto Firebase `quadratic-infinity-zskhn`.
4. Configurar a variável `FOX_ALLOWED_ORIGINS` com a origem exata do app publicado (por exemplo, a origem Cloudflare do Saluve). Para múltiplas origens, separar por vírgula.
5. Fazer deploy do Worker somente depois de criar o bucket e configurar o binding R2.

## Segurança

A rota `GET/HEAD /api/mascots/fox/model.glb` valida o ID token no Firebase, exige e-mail verificado e perfil Firestore aprovado com papel admin/professional, e só então lê o objeto privado do R2. O endpoint não fornece URL pública nem cache compartilhado. O proxy de autenticação Firebase existente no Worker permanece intacto.

## Visualizador

O botão **Testar Raposa 3D** ativa a prévia dentro do Saluve Play. A tela 2D oficial permanece como fallback se WebGL, autenticação, endpoint ou arquivo estiverem indisponíveis. O GLB contém oito animações: Idle, Walk, Run, Jump, Sit, Bark, Idle Alert e Sneak. Os estados de cuidado são associados às animações disponíveis; estados sem clipe próprio usam a ação mais próxima, sem inventar animações inexistentes.
