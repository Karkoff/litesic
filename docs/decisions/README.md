# Decisões arquiteturais (ADR)

Uma decisão por arquivo: `NNNN-titulo.md`, com título `# ADR-NNNN — Título` e as linhas **Status** (Proposta,
Aceita, Substituída por ADR-XXXX), **Data** e **Componentes** (ids de
[`docs/architecture/registry/components.json`](../architecture/registry/components.json)).
As ADRs 0001–0007 registram retroativamente decisões já documentadas no plano, em `AGENTS.md` e nos relatórios.

| ADR | Decisão | Status |
|---|---|---|
| [0001](0001-win32-direct2d-sem-runtime.md) | UI em C++17 + Win32 + Direct2D/DirectWrite, sem runtime extra | Aceita |
| [0002](0002-miniaudio-stb-vorbis.md) | Áudio com miniaudio + stb_vorbis vendorizados | Aceita |
| [0003](0003-mingw-msvcrt-windows7.md) | MinGW-w64/MSVCRT (sem UCRT64) e alvo `_WIN32_WINNT=0x0601` | Aceita |
| [0004](0004-threads-nativas-win32.md) | Threads nativas Win32 e callback de áudio sem bloqueio | Aceita |
| [0005](0005-m9-encerramento-por-decisao.md) | M9 encerrada por decisão, sem certificar Windows 7–10 | Aceita |
| [0006](0006-saidas-de-build-separadas.md) | Saídas de execução separadas dos artefatos internos | Aceita |
| [0007](0007-desempenho-d2d-compartilhado-streaming.md) | Fábrica Direct2D compartilhada e streaming acima de 64 MiB | Aceita |
| [0008](0008-padrao-agentium-e-junit.md) | Estrutura Agentium e testes com JUnit | Aceita |
