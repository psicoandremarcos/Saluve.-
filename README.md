# Saluve

Versão de código: **v1.0.0**. Esta release está em revisão; não representa publicação em produção nem em loja.

- [Guia técnico consolidado: arquitetura, segurança, ambientes, backups, Android e PWA](docs/PRODUCAO_SEGURANCA_BACKUPS.md)
- [Planos, trial e Mercado Pago](docs/PLANOS_ASSINATURAS_MERCADOPAGO.md)
- [Changelog e pendências da próxima versão](docs/CHANGELOG.md)
- [Saluve Play: catálogo, missões e validação](docs/SALUVE_PLAY_230_ATIVIDADES.md)
- [Integração tutor Lumi + Saluve Play](docs/INTEGRACAO_TUTOR_SALUVE_PLAY.md)

## Desenvolvimento e validação

Requer Node.js conforme `.nvmrc`.

```bash
npm install
npm test
npm run lint
npm run build
```

`npm test` inclui regressões de billing e smoke checks do catálogo Play, tutor, missões e mascotes. Não use dados reais nem execute migrações ao validar localmente.
