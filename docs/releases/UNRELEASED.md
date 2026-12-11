# Não publicado

Mudanças no `master` depois de [1.0.1](v1.0.1.md). Nenhuma altera o comportamento visível do aplicativo.

## Alterado

- Estrutura do projeto no padrão Agentium (auditoria de 11/12/2026,
  [relatório](../reports/AGENTIUM-AUDIT-2026-12-11.md)): `AGENTS.md` consolida as regras do antigo `AGENT.md`;
  relatórios datados movidos para `docs/reports/`; plano de arquitetura em `docs/architecture/`;
  skill `litesic-task` em `.agents/skills/`.
- Registro arquitetural com 22 componentes, roadmap M0–M10 e decisões em `docs/decisions/`.

## Adicionado

- `scripts/test.ps1`: executa as suítes com limite de tempo e grava JUnit em `artifacts/tests/junit.xml`;
  níveis `rapido` e `completo` no perfil de testes do Agentium. Alvo `make test-build`.

## Corrigido

- 40 links do relatório de validação M5 apontavam para capturas locais fora do Git; viraram texto com nota datada.
- Avisos de compilação no código próprio: removidas três funções GDI sem uso em `src/mainwnd.cpp` e corrigido
  o cast de `SetProcessDpiAwarenessContext` em `src/app.cpp`; restam só avisos do miniaudio vendorizado.
