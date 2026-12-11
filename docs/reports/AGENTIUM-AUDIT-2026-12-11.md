# Auditoria de engenharia e adequação ao padrão Agentium — 11/12/2026

Pedido do usuário em 11/12/2026: auditar o LiteSic, corrigir os problemas de qualidade de engenharia apontados
pelo Agentium e ajustar a estrutura do projeto ao padrão Agentium; ao final, commit e push.
Nenhum comportamento do aplicativo foi alterado.

## Diagnóstico inicial

`verificar_estrutura` (Agentium) antes da auditoria: **10 erros e 1 aviso**. Uma varredura própria de todos os
links relativos encontrou a causa completa:

| Achado | Gravidade | Situação encontrada |
|---|---|---|
| Links quebrados | Erro | 40 links do relatório M5 apontavam para `build/gui/…`, pasta local ignorada pelo Git (o Agentium listou os 10 primeiros) |
| Perfil de testes vazio | Aviso | `testing.levels` sem níveis: o Agentium não conseguia executar nem conferir testes; `make test` não gera JUnit e para na primeira falha |
| Porta de entrada duplicada | Estrutura | `AGENTS.md` era um modelo vazio; as regras reais estavam em `AGENT.md` e a skill em `.agent/skills/` (fora de `.agents/skills/`) |
| Registro arquitetural raso | Estrutura | 3 componentes genéricos (`APP`, `SRC`, `THIRD-PARTY`), 1 atividade, nenhuma ADR; versões apontavam para o objeto da tag, não para o commit |
| `docs/` desorganizado | Estrutura | 42 relatórios datados misturados aos guias vivos na raiz de `docs/`; plano de arquitetura na raiz do repositório |
| Histórico incompleto | Estrutura | `docs/releases/` só tinha a 1.0.0; faltavam 0.1.0, 1.0.1 e o registro do que não foi publicado |
| Avisos de compilação no código próprio | Qualidade | 3 funções GDI mortas em `src/mainwnd.cpp` (`DrawTitleButton`, `DrawLcdDisplay`, `DrawLcdChar`, resto da migração para Direct2D) e um cast de ponteiro de função em `src/app.cpp:33` (`-Wcast-function-type`) |
| Falha intermitente | Qualidade | `test_themes` x64: a asserção de pixel `PaintedPixel(playlist,…)` falhou uma vez e passou na nova tentativa |

## Matriz de rastreabilidade

| Requisito | Descrição | Implementação | Evidência | Resultado | Pendência |
|---|---|---|---|---|---|
| AUD-01 | Corrigir os links quebrados | Links para `build/gui/` viraram texto com nota datada em [M5-VALIDATION](M5-VALIDATION-2026-10-11.md#f-interface-e-evidências); demais links reescritos na reorganização | Varredura de links: 0 quebrados; `verificar_estrutura` sem erro de link | PASS | — |
| AUD-02 | Perfil de testes executável e com JUnit | `scripts/test.ps1`, alvo `make test-build`, ação `test-build` em `scripts/dev.ps1`, níveis `rapido`/`completo` em `.agentium/project.json` | `executar_testes`: rápido 23 suítes PASS; completo 64 suítes, 382 casos PASS (`artifacts/tests/completo-20261211-092818.log`) | PASS | — |
| AUD-03 | `AGENTS.md` como porta de entrada única | [AGENTS.md](../../AGENTS.md) consolida regras, comandos, decisões e preferências do usuário; `AGENT.md` removido e referências atualizadas | 105 linhas (limite 150); `verificar_estrutura` | PASS | — |
| AUD-04 | Skill do projeto no local padrão | `.agents/skills/litesic-task/` com fluxo atualizado (registro, `executar_testes`, JUnit, trailers) | Arquivo movido com histórico (`git mv`) | PASS | — |
| AUD-05 | Registro arquitetural fiel ao código | 22 componentes derivados dos `#include` de `src/`, com `paths`, dependências sem ciclo e estados de homologação com evidência | `registry.mjs validate`: 0 erros, 0 avisos; `audit`: veredito ok | PASS | Revisão humana da modelagem (`provenance.reviewed=false`) |
| AUD-06 | Roadmap, versões e eventos | `roadmap.json` com M0–M10, desempenho, recuperação, Store, 1.0.1 e esta auditoria; versões com o commit real das tags; eventos de homologação datados | `registry.mjs validate`; `git rev-parse v1.0.0^{commit}` = `3dcdfda`, `v1.0.1^{commit}` = `664bca4` | PASS | — |
| AUD-07 | Decisões registradas | ADRs 0001–0008 em [docs/decisions](../decisions/README.md) | Arquivos e índice | PASS | — |
| AUD-08 | Documentação organizada | 42 relatórios em `docs/reports/`, plano em `docs/architecture/`, índice [docs/README.md](../README.md); `PRIVACY.md` mantido por ser URL pública dos pacotes e da Store; README de evidência só com o alvo dos links trocado; `docs/evidence/m8-consolidation/README.md` intocado (SHA-256 registrado no manifesto), com dois redirecionamentos curtos nos caminhos antigos (`docs/M8-CONSOLIDATION.md`, `docs/M8-REMAINING-REQUIREMENTS-AUDIT.md`) | Varredura de links: 0 quebrados; SHA-256 do README conferido com o manifesto | PASS | Links externos antigos para `docs/<relatório>.md` deixam de resolver (nenhum encontrado nos pacotes) |
| AUD-09 | Histórico de versões | [v0.1.0](../releases/v0.1.0.md), [v1.0.1](../releases/v1.0.1.md) e [UNRELEASED](../releases/UNRELEASED.md) | Arquivos | PASS | — |
| AUD-10 | Eliminar avisos do código próprio | Removidas as 3 funções GDI sem uso; cast via `void (*)(void)` em `src/app.cpp` | Rebuild completo Release x64: 3 avisos, todos em `third_party/miniaudio.h`; incremental x86 sem avisos nos arquivos alterados; nível completo PASS depois da mudança | PASS | — |
| AUD-11 | Builds Release x64 e x86 | `scripts/dev.ps1 -Action build -Architecture 64` e `32` | `build/64/release/LiteSic.exe` e `build/32/release/LiteSic.exe`, código de saída 0 | PASS | Validação manual do executável não feita (sem mudança de comportamento) |
| AUD-12 | Falha intermitente de `test_themes` | Não corrigida nesta auditoria: depende do estado do desktop durante a captura de pixels | Primeira execução completa: 1 falha em `test_themes.cpp:193` (x64); nova tentativa isolada PASS; segunda execução completa PASS | PARCIAL | Investigar a asserção de pixel da playlist durante as 1.980 trocas de tema (responsável: próxima tarefa de qualidade) |
| AUD-13 | Commit e push | Commits temáticos com trailers `Architecture:` em `master` | `git push` para `origin/master` | PASS | — |

## Limites

- A falha intermitente (AUD-12) foi observada uma vez em duas execuções completas; não há dado suficiente
  para estimar sua frequência.
- Componentes marcados `homologado-usuario` citam aceites registrados nos relatórios de encerramento
  (M5–M8); nenhum aceite novo foi pedido ou presumido nesta auditoria.
- Compatibilidade com Windows 7–10 continua não testada (ADR-0005).
