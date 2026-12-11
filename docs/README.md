# Documentação do LiteSic

Índice dos documentos. Componentes, roadmap e versões têm fonte estruturada no
[registro arquitetural](architecture/registry/components.json); os textos abaixo explicam e linkam.

## Guias vivos

| Documento | Conteúdo |
|---|---|
| [../AGENTS.md](../AGENTS.md) | Regras, comandos e decisões obrigatórias para quem implementa |
| [DEVELOPMENT.md](DEVELOPMENT.md) | Toolchain MSYS2, build por variante, testes com JUnit |
| [GUI-AUTOMATION.md](GUI-AUTOMATION.md) | Validação gráfica: captura e entrada restritas ao LiteSic |
| [THEMES.md](THEMES.md) | Arquitetura e catálogo dos 36 temas |
| [STORE-PUBLICATION.md](STORE-PUBLICATION.md) | Procedimento da Microsoft Store ([status](STORE-STATUS.json)) |
| [PRIVACY.md](PRIVACY.md) | Política de privacidade (URL pública usada nos pacotes e na Store; não mover) |
| [ROADMAP.md](ROADMAP.md) | Índice das milestones M0–M10 ([tarefas](milestones/M0.md)) |
| [../PROJECT_STATE.md](../PROJECT_STATE.md) | Estado canônico e decisões do usuário |

## Arquitetura e decisões

- [architecture/PLANO-VSCODE.md](architecture/PLANO-VSCODE.md) — plano original de produto e arquitetura.
- [architecture/registry/](architecture/registry/components.json) — componentes, [roadmap](architecture/registry/roadmap.json),
  [versões](architecture/registry/versions.json) e [eventos](architecture/registry/events.json).
- [decisions/](decisions/README.md) — ADRs.
- [design/](design/UI-COMPONENTS.md) — componentes e plano de UI/UX.
- [plans/](plans/README.md) — planos de trabalhos com várias etapas.

## Histórico

- [releases/](releases/UNRELEASED.md) — notas por versão: [0.1.0](releases/v0.1.0.md), [1.0.0](releases/v1.0.0.md),
  [1.0.1](releases/v1.0.1.md) e mudanças ainda não publicadas.
- `reports/` — relatórios datados de validação, encerramento e auditoria (não são reescritos; correções entram
  como nota datada). Mais recente: [auditoria Agentium](reports/AGENTIUM-AUDIT-2026-12-11.md).
- `evidence/` — evidências versionadas citadas pelos relatórios (logs, capturas, manifestos).
- `M8-CONSOLIDATION.md` e `M8-REMAINING-REQUIREMENTS-AUDIT.md` na raiz de `docs/` são só redirecionamentos
  exigidos por evidências com hash registrado.

### Relatórios por tema

| Tema | Relatórios |
|---|---|
| Milestones | [M5 validação](reports/M5-VALIDATION-2026-10-11.md), [M5](reports/M5-CLOSEOUT-2026-10-11.md), [M6](reports/M6-CLOSEOUT-2026-10-11.md), [M6 EQ](reports/M6-EQUALIZER-2026-10-11.md), [M6 integrada](reports/M6-INTEGRATED-VALIDATION-2026-10-11.md), [M7](reports/M7-CLOSEOUT-2026-10-11.md), [M7 integrada](reports/M7-INTEGRATED-VALIDATION.md), [M7 compactação](reports/M7-VISIBILITY-COMPACTION.md), [M8](reports/M8-COMPLETION.md), [M8 consolidação](reports/M8-CONSOLIDATION.md), [M8 restante](reports/M8-REMAINING-REQUIREMENTS-AUDIT.md), [M9](reports/M9-CLOSEOUT-2026-10-11.md), [auditoria do roadmap](reports/ROADMAP-IMPLEMENTATION-AUDIT.md) |
| Internacionalização | [requisitos](reports/M8-I18N-REQUIREMENTS.md), [T6 catálogos](reports/M8-T6-I18N.md), [T7 seleção](reports/M8-T7-LANGUAGE-SELECTION.md), [T8 inventário](reports/M8-T8-CONTROL-INVENTORY.md), [T8 tooltips](reports/M8-T8-TOOLTIPS.md) |
| Playlist | [UI](reports/PLAYLIST-UI-2026-10-11.md), [favoritas](reports/PLAYLIST-FAVORITES-2026-10-11.md), [rodapé](reports/PLAYLIST-FOOTER-2026-10-11.md), [rolagem](reports/PLAYLIST-SCROLL-2026-10-11.md), [pesquisa](reports/SEARCH-FREEZE-2026-10-11.md), [exportação 1.0.1](reports/PLAYLIST-EXPORT-1.0.1.md) |
| Player e janelas | [ajustes](reports/PLAYER-ADJUSTMENTS-2026-10-11.md), [título](reports/TITLE-SCROLL-2026-10-11.md), [botões](reports/UI-BUTTON-STATES-2026-10-11.md), [visualizador](reports/VISUALIZER-TOGGLE-2026-10-11.md), [volume](reports/VOLUME-DOCKING-2026-10-11.md), [encaixe](reports/WINDOW-SNAP-2026-10-11.md), [aparência](reports/APPEARANCE-PERSISTENCE-2026-10-11.md), [GUI](reports/GUI-VALIDATION-2026-10-11.md) |
| Áudio e desempenho | [transição de faixas](reports/AUDIO-TRANSITION-AUDIT-2026-10-11.md), [recuperação da saída](reports/PLAYBACK-IDLE-RECOVERY-2026-10-15.md), [desempenho](reports/PERFORMANCE-AUDIT.md) |
| Build e distribuição | [ambiente inicial](reports/VALIDATION-2026-10-10.md), [entrega](reports/DELIVERY-2026-10-11.md), [runtime limpo](reports/CLEAN-RUNTIME-2026-10-12.md), [intermitências](reports/INTERMITTENT-FAILURES-2026-10-12.md), [portabilidade](reports/PORTABILITY-2026-10-12.md), [pré-distribuição](reports/PRE-DISTRIBUTION-RELEASE-2026-10-12.md), [release desktop](reports/DESKTOP-RELEASE-2026-11-03.md) |
