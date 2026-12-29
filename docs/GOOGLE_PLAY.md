# Google Play — Saluve (preparação, sem publicação)

Estado verificado em 29/12/2026: conta de desenvolvedor ainda não criada;
cadastro de organização iniciado no Play Console (nome público: Saluve),
parado na etapa do perfil de pagamentos / número D-U-N-S. Taxa única de
registro de USD 25 ainda não paga (aguarda autorização). Nada foi publicado.

## Conta de organização — o que a Google pede

- Número D-U-N-S da empresa (Dun & Bradstreet) — obrigatório para organização;
  sem ele o cadastro não avança. Solicitação gratuita pode levar dias/semanas.
- Nome e endereço legais idênticos aos do registro D-U-N-S.
- Documento comercial oficial (ex.: cartão CNPJ / contrato social) para
  verificação da organização, quando solicitado.
- E-mail e telefone de contato verificados (códigos por e-mail/SMS).
- Taxa única de USD 25 (cartão internacional) — só pagar com autorização.
- Depois: verificação de identidade/organização pode levar alguns dias.

## AAB assinado

- appId: `com.saluve.app` (capacitor.config.json); versionName vem do
  package.json (1.1.0); versionCode definido no workflow.
- O workflow `android.yml` gera apenas APK **debug** (keystore de debug,
  SHA-1 fixo p/ login Google). Isso **não** é aceito na Play.
- Novo workflow: `.github/workflows/android-release-aab.yml`
  (Actions > Android Release AAB > Run workflow) gera `bundleRelease`
  assinado com a chave de **upload** e publica o `.aab` como artefato.
  Não envia nada para a Play.
- Antes da primeira execução, gerar a keystore de upload (guardar arquivo
  e senhas fora do repositório, em cofre) e cadastrar os secrets:
  `SALUVE_UPLOAD_KEYSTORE_BASE64`, `SALUVE_UPLOAD_KEYSTORE_PASSWORD`,
  `SALUVE_UPLOAD_KEY_ALIAS`, `SALUVE_UPLOAD_KEY_PASSWORD`.

  Exemplo local (não commitar a keystore):

  ```bash
  keytool -genkeypair -v -keystore upload.keystore -alias upload \
    -keyalg RSA -keysize 2048 -validity 10000
  base64 -w0 upload.keystore   # valor do secret SALUVE_UPLOAD_KEYSTORE_BASE64
  ```

- No primeiro upload, ativar o Play App Signing (a Google guarda a chave
  de assinatura final; a nossa é só a de upload e pode ser redefinida).
- Adicionar o SHA-1 do certificado de assinatura da Play (e o de upload)
  no Firebase (projeto saluve-497823) para o login Google funcionar em
  release — hoje só o SHA-1 de debug está previsto.

## Ficha da loja (rascunho pt-BR)

- Nome do app (máx. 30): `Saluve`
- Descrição curta (máx. 80):
  `Acompanhamento terapêutico, psicopedagógico e educacional integrado.`
- Descrição completa (rascunho, revisar antes de enviar):

  > O Saluve é uma plataforma integrada de acompanhamento terapêutico,
  > psicopedagógico e educacional, voltada ao desenvolvimento, à
  > aprendizagem e à inclusão. Profissionais organizam pacientes/alunos,
  > sessões, prontuários, planos de intervenção, relatórios, agenda,
  > financeiro e comunicação com famílias e escolas em um só lugar,
  > com recursos de IA para apoiar registros e relatórios.
  >
  > O Saluve é uma ferramenta de apoio ao profissional e não substitui
  > avaliação, diagnóstico ou tratamento clínico.

- Categoria sugerida: Saúde e fitness (alternativa: Educação).
  Evitar "Medicina" sem validar exigências de apps de saúde.
- Tags: terapia, psicopedagogia, educação inclusiva, prontuário.
- E-mail de suporte: (definir e-mail público)
- Telefone/site de suporte: (definir; site é opcional, mas recomendado)
- Política de privacidade: publicar URL pública a partir de
  `public/privacidade.html` (domínio definitivo a confirmar) e usar a
  mesma URL na ficha e na seção Segurança dos dados.
- Gráficos necessários: ícone 512x512 PNG, gráfico de destaque
  1024x500, ao menos 2 screenshots de celular (recomendado 4-8).
  Assets atuais em `public/` (icon-512.png etc.) — conferir dimensões
  e gerar screenshots reais do app antes do envio.

## Declarações do Play Console (preparar respostas)

- Acesso ao app: login obrigatório — fornecer conta de teste p/ revisão.
- Anúncios: declarar se há ou não (app não exibe anúncios).
- Classificação de conteúdo: preencher questionário (IARC).
- Público-alvo: definir faixas etárias; se incluir crianças, valem as
  regras do programa Famílias e consentimento de responsáveis (LGPD).
- Segurança dos dados: mapear coleta (conta, dados de pacientes/alunos,
  dados de saúde, financeiro, identificadores), criptografia em trânsito,
  exclusão de conta/dados e compartilhamento (Firebase/Google, IA).
- Apps de saúde: declarar funcionalidades de saúde, se aplicável.
- Compras no app: hoje os planos usam Mercado Pago na web. Dentro do
  app Android, bens/serviços digitais tendem a exigir Google Play
  Billing — decidir antes do envio (ocultar compra no Android, usar
  Play Billing ou enquadramento permitido) para evitar rejeição.
- Permissões sensíveis: revisar o AndroidManifest gerado (câmera,
  microfone, notificações, arquivos) e justificar cada uma.

## Ordem sugerida

1. Obter/confirmar D-U-N-S e concluir cadastro + taxa (com autorização).
2. Gerar keystore de upload + secrets e rodar o workflow do AAB.
3. Criar o app no Console (com.saluve.app), ficha, declarações e
   teste interno com o AAB antes de qualquer produção.
