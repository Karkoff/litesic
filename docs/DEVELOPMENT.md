# Ambiente de desenvolvimento Windows

## Build solicitada pelo usuário

Por preferência permanente registrada em 11/10/2026, todo pedido de build
gera **Release x64 e x86**, salvo instrução explícita em contrário:

```powershell
./scripts/dev.ps1 -Action build -Architecture 64
./scripts/dev.ps1 -Action build -Architecture 32
```

Executáveis: `build/64/release/LiteSic.exe` e
`build/32/release/LiteSic.exe`. Builds Debug são adicionais e não substituem
essas entregas. Ver a regra em [AGENTS.md](../AGENTS.md).

## Testes com JUnit (perfil Agentium) — 11/12/2026

`scripts/test.ps1` compila as suítes (`make test-build` via `scripts/dev.ps1`), executa cada binário com
limite de tempo (padrão 300 s, encerra a árvore de processos) e grava JUnit em `artifacts/tests/junit.xml`:
um `testsuite` por executável, um `testcase` por linha `PASS <caso>` e uma falha quando o processo sai com
código diferente de zero.

```powershell
./scripts/test.ps1 -Level rapido                         # suítes sem janelas, Release x64 (≈ 15 s sem recompilar)
./scripts/test.ps1 -Level completo -Architecture 64,32   # todas as suítes, x64 e x86 (desktop interativo)
./scripts/test.ps1 -Level completo -NoBuild              # reaproveita binários já compilados
```

Os mesmos níveis estão em `.agentium/project.json` (`testing.levels`) e são executados pela ferramenta
`executar_testes`. `make test` continua rodando tudo em sequência dentro do MSYS2, sem JUnit.
Suítes com janelas: `test_eq_window`, `test_i18n_window`, `test_language_window`, `test_m8_remaining`,
`test_player_window`, `test_playlist_window`, `test_themes`, `test_tooltip` e `test_window_integration`.

## Saídas separadas de execução e desenvolvimento — 12/10/2026

`build/<64|32>/<release|debug>/` contém somente `LiteSic.exe` e
`locales/<idioma>/messages.tsv` (18 idiomas). Objetos e dependências ficam em
`build/internal/<arquitetura>/<configuração>/obj/`; testes em `tests/`;
probes em `diagnostics/`; logs do helper em `logs/`; identificação em
`identity/build.json`, no mesmo diretório interno. Testes e probes recebem
seus próprios catálogos, pois o runtime resolve recursos junto ao executável.
Arquivos temporários das suítes continuam sob `build/`, fora das pastas de execução.
O Makefile e os caminhos de execução/depuração do VS Code preservam as quatro variantes.

```powershell
# Recompilar cada unidade, sem reutilizar objetos:
./scripts/dev.ps1 -Architecture 64 -Rebuild
./scripts/dev.ps1 -Architecture 32 -Rebuild
# A mesma opção funciona com -DebugBuild; -Jobs limita o paralelismo (padrão 4).
./scripts/dev.ps1 -Action test -Architecture 64
# Migrar apenas artefatos conhecidos do layout antigo; desconhecidos interrompem a limpeza:
./scripts/clean-runtime.ps1 -WhatIf
./scripts/clean-runtime.ps1
# Validação de inicialização exige desktop interativo e usa perfis novos explícitos:
./.tools/gui-venv/Scripts/python.exe scripts/diagnostics/validate_release.py
```

`make clean` remove somente saídas conhecidas da variante selecionada; preserva
catálogos, dados e arquivos desconhecidos. `run` prepara também os catálogos.
`scripts/dev.ps1` registra commit, alterações locais, hashes dos inputs,
compilador, intervalo da build, caminho, tamanho e SHA-256 do executável.
Os logs usam `pipefail` para conservar o erro real de compilação/teste.
O comando direto `make` mantém a mesma separação, mas a identificação JSON e
os logs automáticos são responsabilidade do helper PowerShell.

Esta preparação é anterior à M10: não gera instalador ou pacote de distribuição.
Resultado e identificação da preparação: [relatório](reports/CLEAN-RUNTIME-2026-10-12.md).
Release publicada para avaliação humana: [identidades e validação](reports/PRE-DISTRIBUTION-RELEASE-2026-10-12.md).
As cinco correções exclusivas dos testes, com 92/92 amostras dirigidas e quatro
suítes 31/31, estão no [diagnóstico de intermitências](reports/INTERMITTENT-FAILURES-2026-10-12.md).
O verificador Release também observa avanço real da reprodução via MSAA,
ícone embutido e bibliotecas D2D/DirectWrite, sem instrumentar o aplicativo.
Ele requer o ambiente Python de automação já documentado e não certifica
qualidade visual/auditiva ou uso contínuo de dias.

## Auditoria integrada M6 — 11/10/2026

Estado atual: **M6 COMPLETE**, após aceite final informado pelo usuário.
Ver [encerramento e validação final](reports/M6-CLOSEOUT-2026-10-11.md).
A [validação integrada](reports/M6-INTEGRATED-VALIDATION-2026-10-11.md) permanece
como registro histórico da etapa READY_FOR_HUMAN_ACCEPTANCE.
As seções anteriores à implementação, mantidas abaixo como histórico,
não descrevem o estado atual do EQ. Para testes sem captura de janelas:
`$env:LITESIC_NO_CAPTURE='1'` antes de `scripts/dev.ps1 -Action test`.
As verificações de pixels dessas janelas são explicitamente pendentes,
enquanto controles, geometria, áudio, estado, persistência e recursos são
testados. `eq-probe.exe <modo> [segundos]` usa pintura normal, sem PrintWindow;
modo 10 alterna temas/presets e mantém LCD/OSC/painéis na carga offline;
FFT é medido separadamente no modo 3.
Não mede saída física ou underruns do dispositivo.

## Atualização M6 — 11/10/2026

EQ real integrado ao grafo miniaudio: dez bandas, PRE, bypass, presets,
persistência e painel com os 36 temas. Quatro builds e suítes passaram:
20 executáveis, 105 verificações por variante na rodada original. M6 está
COMPLETE após confirmação do usuário. Ajustes posteriores incluem encaixe
do EQ/playlist e título rolando no LCD. [Contratos, testes, medições e limites](reports/M6-EQUALIZER-2026-10-11.md).
`scripts/dev.ps1 -Action eq-probe` mede o grafo offline;
`scripts/diagnostics/run_eq_probe.ps1` compara três rodadas com áudio de b27da1e.
`scripts/gui.ps1 -Action launch -Validation` usa INI/playlist isolados.

As notas abaixo registram também o ambiente e etapas anteriores à M6.

Atualização UI/UX: player e playlist migrados parcialmente para Direct2D/DirectWrite,
EQ explicitamente indisponível até DSP real. A suíte atual tem dezesseis binários,
89 verificações por variante (356 execuções nas quatro), incluindo sete casos
de temas; 27 guardas de automação. Ver [sistema de temas](THEMES.md) e
[relatório UI/UX histórico](design/UI-VALIDATION-2026-10-11.md)
para capturas, aumento de memória, fases pendentes e limites DPI/Windows 7.

Este procedimento mantém o ambiente usado na M5. A playlist está implementada;
seu checkpoint manual passou. Os novos temas aguardam aceite visual humano.
Equalizador (M6) e integração das
janelas (M7) permanecem planejados. Validação atual:
[M5-CLOSEOUT-2026-10-11.md](reports/M5-CLOSEOUT-2026-10-11.md), [THEMES.md](THEMES.md)
e [playlist/menus atuais](reports/PLAYLIST-UI-2026-10-11.md). Histórico do ambiente:
[VALIDATION-2026-10-10.md](reports/VALIDATION-2026-10-10.md).

## Requisitos e escolha da toolchain

- Máquina de desenvolvimento: Windows 10/11 x64, Git e VS Code.
- MSYS2 x64, GNU Make, GCC/G++, binutils (`ld`, `windres`, `objdump`) e GDB.
- MINGW64/MSVCRT para x64; MINGW32/MSVCRT para x86. Não usar UCRT64 neste
  projeto. Os compiladores C e C++ vêm no mesmo pacote GCC.
- C17 para as unidades C e C++17 para C++; Unicode e `_WIN32_WINNT=0x0601`.
- Extensão VS Code `ms-vscode.cpptools`; Makefile Tools é opcional.

O MSYS2 atual exige Windows recente para executar suas ferramentas, mas ainda
permite mirar Windows 7 com MINGW64/MINGW32. Esses ambientes são legados;
registrar as versões usadas antes de atualizar. Isso não certifica os binários
no Windows 7. M9 está COMPLETE por decisão explícita do usuário;
Windows 11 tem funcionamento confirmado. Testes práticos Windows 7/8/8.1/10
e validação específica x86/x64 ficam para execução futura pelo usuário,
sem bloquear o avanço nem reabrir automaticamente a milestone.
Ver [registro M9](reports/M9-CLOSEOUT-2026-10-11.md).
Fontes: [suporte Windows](https://www.msys2.org/docs/windows_support/) e
[ambientes](https://www.msys2.org/docs/environments/).

Não é necessário instalar MSVC, Windows SDK separado, CMake, Qt, FFTW ou .NET.
Os headers e bibliotecas de importação Win32 vêm com MinGW-w64. O build usa
`comdlg32`, `user32`, `kernel32`, `gdi32`, `ole32`, `winmm` e funções matemáticas
do runtime. As bibliotecas GCC/C++ são vinculadas estaticamente; DLLs de sistema
Windows continuam necessárias. Verifique os imports após trocar a toolchain.

## Instalação isolada e verificável

Por padrão, o projeto usa `.tools/msys64` (ignorado pelo Git), sem modificar
PATH global nem as configurações globais do VS Code. Use caminho NTFS curto,
ASCII e sem espaços para o repositório/toolchain.

1. Obtenha o arquivo oficial `msys2-base-x86_64-20260927.sfx.exe` em
   [releases MSYS2](https://github.com/msys2/msys2-installer/releases/tag/2026-09-27).
   Baixe também o `.sha256` correspondente e compare com
   `Get-FileHash -Algorithm SHA256`. Consulte o
   [guia oficial](https://www.msys2.org/docs/installer/) para assinatura GPG.
2. Extraia o arquivo com `-y -o<raiz-do-projeto>/.tools`. O pacote cria
   `msys64` dentro dessa pasta. O SHA-256 validado nesta preparação foi
   `ad336cccfda47758b5e15cda993fbba421115cb0b126697daef1ee4dfe37209f`.
3. Em PowerShell na raiz do projeto:

   ```powershell
   $env:MSYSTEM = 'MINGW64'
   $env:CHERE_INVOKING = '1'
   & .\.tools\msys64\usr\bin\bash.exe -lc 'pacman -Syu --noconfirm'
   # Se a atualização encerrar o shell, execute de novo em um novo processo:
   & .\.tools\msys64\usr\bin\bash.exe -lc 'pacman -Syu --noconfirm'
   & .\.tools\msys64\usr\bin\bash.exe -lc 'pacman -S --needed --noconfirm make mingw-w64-x86_64-gcc mingw-w64-x86_64-gdb mingw-w64-i686-gcc mingw-w64-i686-gdb'
   ```

As dependências transitivas são resolvidas e verificadas pelo pacman. Os
pacotes i686 são necessários somente para desenvolver/validar x86. Não misture
objetos ou arquivos de runtime de UCRT64, Git Bash, MSVC e MINGW64/MINGW32.
O Bash do Git e o `bash.exe` do Windows/WSL não substituem o Bash do MSYS2.

Para reutilizar outra instalação, passe `-Msys2Root C:\msys64` ao script ou
defina `LITESIC_MSYS2_ROOT` no ambiente do processo. Ajuste também
`compilerPath` e `miDebuggerPath` dos arquivos `.vscode` para essa instalação;
eles apontam por padrão para a cópia local do workspace.

## Compilar, testar e executar

PowerShell, na raiz do projeto:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/dev.ps1
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/dev.ps1 -DebugBuild
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/dev.ps1 -Architecture 32
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/dev.ps1 -Architecture 32 -DebugBuild
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/dev.ps1 -Action test
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/dev.ps1 -Action test -DebugBuild
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/dev.ps1 -Action run -DebugBuild
```

Acrescente `-Architecture 32` para testar/executar x86. A opção `Bypass` vale
somente para esse processo PowerShell; não altera a política global.
O script seleciona MSYSTEM e temporários graváveis, restaura o ambiente do
processo e propaga o código de saída do Make.

No shell MSYS2 também funcionam `make`, `make DEBUG=1`, `make ARCH=32`,
`make ARCH=32 DEBUG=1`, `make test` e `make run`. Combine ARCH/DEBUG para
selecionar a variante. Saídas:

| Variante | Executável |
|---|---|
| x64 Release | `build/64/release/LiteSic.exe` |
| x64 Debug | `build/64/debug/LiteSic.exe` |
| x86 Release | `build/32/release/LiteSic.exe` |
| x86 Debug | `build/32/debug/LiteSic.exe` |

`make clean` remove somente a variante selecionada, por exemplo
`make ARCH=32 DEBUG=1 clean`. Feche o executável antes de recompilar.
Headers são rastreados por arquivos `.d`; recursos dependem explicitamente
do manifest e do ícone. Release usa `-O2`; Debug usa `-g -O0` sem `NDEBUG`.

## VS Code

Para captura e interação com a interface nativa, consulte
[GUI-AUTOMATION.md](GUI-AUTOMATION.md). `scripts/gui.ps1` é exclusivo de
desenvolvimento, tem dependências Python isoladas e foi validado com evidências
reais em [GUI-VALIDATION-2026-10-11.md](reports/GUI-VALIDATION-2026-10-11.md).

- `Ctrl+Shift+B`: **Compilar (Debug 64 bits)**.
- **Terminal > Executar Tarefa**: escolher build ou testes Debug/Release,
  32/64 bits. As tarefas chamam `scripts/dev.ps1` com caminhos do workspace.
- **Executar e Depurar**: escolher **Depurar LiteSic (64 bits)** ou
  **(32 bits)** e pressionar F5. O `preLaunchTask` compila a variante correta.
- Coloque um breakpoint em `wWinMain` (`src/app.cpp`) para verificar símbolos
  e execução. Use F10/F11 para avançar e Shift+F5 para encerrar a depuração.
- **C/C++: Select IntelliSense Configuration** permite escolher 32/64 bits.

O depurador da extensão C/C++ usa `cppdbg`, `MIMode: gdb` e GDB da mesma
arquitetura do build. Nesta máquina, a sessão x86 apresentou uma exceção
inicial no carregador `ntdll!ZwMapViewOfSection` e uma pausa subsequente antes
de alcançar o breakpoint. Duas continuações permitiram iniciar normalmente.
Não foi configurada supressão global de exceções. A sessão x64 chegou ao
breakpoint diretamente. Isso é uma limitação observada do debug x86, não
uma certificação de ausência de falhas. Fonte de configuração:
[referência de launch.json](https://code.visualstudio.com/docs/cpp/launch-json-reference).

## Dependências incorporadas e limites dos testes

Preservadas sem atualização: miniaudio **0.11.25** e stb_vorbis **1.22** em
`third_party/`. WAV/MP3/FLAC usam decoders internos do miniaudio; OGG usa
stb_vorbis. `stb_vorbis.h` é uma adaptação local de declarações.
`src/ma_config.h` é compartilhado por `audio.cpp` e `miniaudio_impl.c`.
FFT, janela Hann, espectro e buffer circular são implementações do projeto.
Não há biblioteca externa de FFT, framework gráfico ou framework de testes.

O baseline anterior à UI/UX executava doze binários: 27 casos anteriores (tempo, FFT, amplitude,
buffer circular e smoke de dependências), 41 casos da M5 e cinco casos de
regressão para repetição/encaixe: 73 por variante, 292 nas quatro variantes.
Os novos cobrem playlist (11), M3U (6), tags (8), controlador (8), áudio real
offline (6), worker (3) e integração da janela Win32 (4).
O teste da janela cria e oculta sua própria janela, entrega `HDROP` no mesmo
processo e processa mensagens reais; não envia mouse/teclado ao desktop.
O smoke aceita caminhos de áudio como argumentos para testar outros formatos.
Qualquer binário que falhar interrompe a suíte e causa erro no Make.

Os testes de FFT/buffer/amplitude contêm cópias de algoritmos e não comprovam
integralmente o código de produção. Os novos testes da M5 vinculam componentes
de produção. INI e equalizador ainda não estão implementados. A GUI é validada
também pelo [auxiliar local](GUI-AUTOMATION.md); qualidade audível e Windows 7
continuam exigindo validação humana/VM.

Na M5 foram validados tempos/seek com arquivo 44,1 kHz e motor 48 kHz,
corrigidos os guards de áudio carregado, a espera do callback pelo lock da UI,
a navegação no fim da faixa e a atualização do seek no fim da lista.
As divergências dos testes antigos de DSP permanecem registradas. Não iniciar
M6 antes de cumprir o checkpoint manual da M5 e receber autorização.
