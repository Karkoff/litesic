# AGENTS.md — LiteSic

Player de áudio local para Windows, inspirado no Winamp, em C++17 nativo (Win32 + Direct2D/DirectWrite,
miniaudio + stb_vorbis): player, equalizador de 10 bandas e playlist em painéis encaixáveis, 36 temas e
18 idiomas, distribuído como `.exe` estático x64/x86 (ZIP padrão e portátil). Alvo: Windows 7–11.

Estado atual: [PROJECT_STATE.md](PROJECT_STATE.md) · roadmap: [docs/ROADMAP.md](docs/ROADMAP.md) ·
plano de arquitetura: [docs/architecture/PLANO-VSCODE.md](docs/architecture/PLANO-VSCODE.md).

## Comandos

Toolchain isolada em `.tools/msys64` (MSYS2 MINGW64/MINGW32, nunca UCRT64); preparo em
[docs/DEVELOPMENT.md](docs/DEVELOPMENT.md). Rode a partir da raiz, em PowerShell:

```powershell
./scripts/dev.ps1 -Action build -Architecture 64        # Release x64 → build/64/release/LiteSic.exe
./scripts/dev.ps1 -Action build -Architecture 32        # Release x86 → build/32/release/LiteSic.exe
./scripts/dev.ps1 -Action build -Architecture 64 -DebugBuild
./scripts/test.ps1 -Level rapido                        # suites sem janelas, x64, JUnit em artifacts/tests/
./scripts/test.ps1 -Level completo -Architecture 64,32  # todas as suites (desktop interativo)
./scripts/package-desktop.ps1                           # quatro ZIPs da release desktop
```

Perfil de testes do Agentium (`.agentium/project.json`): `rapido` (≤ 2 min, 60 s por suíte) e `completo` (≤ 15 min, 300 s por suíte).
Prefira a ferramenta `executar_testes`. Dentro do MSYS2, `make ARCH=64 DEBUG=0`, `make test` e
`make test-build` continuam válidos.

**Preferência permanente de build (11/10/2026):** todo pedido de build gera **Release x64 e x86**
e entrega os dois caminhos. Debug é adicional, nunca substitui as releases, salvo instrução explícita.

## Regras

- Afirme só o que foi verificado: resultado sem evidência não é PASS. Compilar não é validar a interface.
- Mudança de comportamento atualiza a documentação e o histórico (`docs/releases/`) na mesma entrega.
- Nunca versione segredos, caches, modelos ou binários grandes (`build/`, `.tools/`, `artifacts/` são ignorados).
- Relatórios históricos (`docs/reports/`, `docs/evidence/`) não são reescritos; correções entram como nota datada.
- Não declarar compatibilidade não testada: Windows 11 confirmado; Windows 7/8/8.1/10 e validação
  específica x86/x64 pendentes, sem bloquear o avanço ([ADR 0005](docs/decisions/0005-m9-encerramento-por-decisao.md)).

### Decisões técnicas obrigatórias

Detalhes e justificativas em [docs/decisions/](docs/decisions/README.md).

- **UI**: C++17 + Win32 + Direct2D 1.0/DirectWrite (GDI só como fallback). Nada de Qt, WinUI, .NET, MFC
  ou runtime extra ([ADR 0001](docs/decisions/0001-win32-direct2d-sem-runtime.md)).
- **Áudio**: miniaudio + stb_vorbis em `third_party/` ([ADR 0002](docs/decisions/0002-miniaudio-stb-vorbis.md)).
- **Compilador**: MinGW-w64/MSVCRT via MSYS2; alvo mínimo `_WIN32_WINNT=0x0601`
  ([ADR 0003](docs/decisions/0003-mingw-msvcrt-windows7.md)). API mais nova que o Windows 7 só com fallback.
- **Build**: `Makefile` + `scripts/dev.ps1`; saídas separadas por variante em `build/<arq>/<config>/`
  e artefatos internos em `build/internal/` ([relatório](docs/reports/CLEAN-RUNTIME-2026-10-12.md)).

### Regras de código (não negociáveis)

1. Use sempre as variantes **`...W` (Unicode)** das funções Win32 para nomes de arquivo.
2. **Proibido `std::thread`/`std::mutex`/`std::condition_variable`**: use `CreateThread` e
   `CRITICAL_SECTION` (sem `winpthread`; [ADR 0004](docs/decisions/0004-threads-nativas-win32.md)).
3. O **callback de áudio** (thread do miniaudio) nunca trava, aloca (`new`/`malloc`) ou toca em janelas —
   apenas `PostMessage` para a UI.
4. Antes de usar API nova do Windows, confira "Minimum supported client" (Windows 7) ou forneça fallback.
5. Não introduza dependências novas sem necessidade: o objetivo é um `.exe` único e estático.

### Testes

- Lógica pura sem janela (M3U, INI, DSP do EQ, playlist, tags, i18n) **deve** ter teste unitário em `tests/`,
  com os macros de `tests/check.h` (`CASE` imprime `PASS <caso>`; `CHECK` falha com código 1).
- Suítes com janelas reais (`*_window`, `test_themes`, `test_tooltip`, `test_m8_remaining`) exigem desktop
  interativo; `LITESIC_NO_CAPTURE=1` desativa só as asserções de captura de pixels.
- Interface: siga [docs/GUI-AUTOMATION.md](docs/GUI-AUTOMATION.md); inspecione a captura antes de clicar e
  confirme o resultado visualmente. Ao fim de milestone com 🖥️, peça a validação manual do usuário.
- Correção de defeito traz um teste que falhava antes e passa depois.

### Fluxo de tarefas e Git

- Tarefas do roadmap seguem a skill `.agents/skills/litesic-task/` (IDs `M<n>-T<n>`).
- **Preferência permanente do usuário (11/10/2026):** concluída a tarefa e suas verificações, fazer commit e
  push para o remote da branch atual sem pedir nova confirmação. Incluir só as alterações da tarefa,
  preservar alterações alheias, nunca forçar push nem usar `--no-verify`. Uma instrução explícita posterior
  em contrário prevalece. Se falhar, relate o estado real.
- Commits temáticos com trailers `Architecture:` / `Task:` (skill `git-conventions`).
- Travou numa API (miniaudio, Win32, stb_vorbis)? Consulte a documentação oficial (MCP context7, se
  disponível) e exemplos (MCP github) antes de perguntar ao usuário. Não adivinhe assinaturas.

## Mapa de pastas

| Pasta | Conteúdo |
|---|---|
| `src/` | Aplicação (janelas, áudio, playlist, EQ, i18n, temas); componentes no registro arquitetural |
| `tests/` | Suítes C/C++ e fixtures de áudio |
| `third_party/` | miniaudio, stb_vorbis (versões em `third_party/README.md`) |
| `res/`, `public/` | Recursos do executável (ícone, manifest, `app.rc`) e logotipos |
| `locales/` | 18 catálogos `messages.tsv` copiados ao lado do executável |
| `scripts/` | Build/teste (`dev.ps1`, `test.ps1`), empacotamento, automação GUI e diagnósticos |
| `packaging/` | Pacotes desktop e Microsoft Store, licenças |
| `docs/` | Guias vivos; `reports/` (relatórios datados), `evidence/`, `milestones/`, `design/`, `releases/` — [índice](docs/README.md) |

<!-- agentium:begin bootstrap -->
## Estrutura Agentium

Mapa para qualquer agente (gerado pelo Agentium). As regras acima prevalecem sobre este bloco.

- Mapa completo: `.agentium/project.json`
- Arquitetura e roadmap: `docs/architecture/registry/` · decisões: `docs/decisions/` · planos: `docs/plans/`
- Histórico: `docs/releases` · verificação: skill `testing-strategy`
- Skills: `.agents/skills/` (carregue só as da atividade em curso)
<!-- agentium:end bootstrap -->
