# ADR-0008 — Estrutura Agentium e testes com JUnit

- **Status:** Aceita
- **Data:** 2026-12-11
- **Componentes:** BUILD, TESTS, APP

## Contexto

As regras viviam em `AGENT.md` e `.agent/skills/`, mais de 40 relatórios datados ocupavam a raiz de `docs/`, o
registro arquitetural tinha só 3 componentes e o perfil de testes estava vazio: o Agentium não conseguia
executar nem conferir testes.

## Decisão

- `AGENTS.md` é a única porta de entrada para agentes; skills em `.agents/skills/`.
- Relatórios datados em `docs/reports/`; na raiz de `docs/` ficam só guias vivos e arquivos com URL pública
  (`PRIVACY.md`) ou caminho fixo em scripts (`I18N-*.json`, `STORE-STATUS.json`).
- `scripts/test.ps1` compila (`make test-build`), executa cada suíte com limite de tempo e grava JUnit em
  `artifacts/tests/junit.xml`. Níveis: `rapido` (sem janelas, x64) e `completo` (todas as suítes, x64 + x86).
- O registro em `docs/architecture/registry/` é a fonte de componentes, roadmap e versões.

## Consequências

Links antigos para `docs/<RELATÓRIO>.md` em clones externos deixam de resolver; dentro do repositório todos
foram reescritos. Evidências com hash registrado não são editadas: para elas ficam redirecionamentos curtos
no caminho antigo (hoje `docs/M8-CONSOLIDATION.md` e `docs/M8-REMAINING-REQUIREMENTS-AUDIT.md`). [Relatório da auditoria](../reports/AGENTIUM-AUDIT-2026-12-11.md).
