# ADR-0007 — Fábrica Direct2D compartilhada e streaming acima de 64 MiB

- **Status:** Aceita
- **Data:** 2026-10-12
- **Componentes:** UI-RENDER, AUDIO, UI-PLAYER

## Decisão

Aprovada pelo usuário (**PERF-DEC-2026-10-12**): uma fábrica Direct2D compartilhada (um dispositivo D3D em vez
de um por janela), decodificação em streaming para arquivos acima de 64 MiB (≈ 10 ms de silêncio por seek
nesses arquivos) e um único relógio de repintura com título longo.

## Consequências

Repouso x64 de 81 para 45 threads; FLAC de 60 min de +502 para +0,1 MiB; WAV de 1,31 GB volta a tocar no x86.
Validações não executadas ficam como observações. [Relatório](../reports/PERFORMANCE-AUDIT.md).
