# ADR-0002 — Áudio com miniaudio + stb_vorbis vendorizados

- **Status:** Aceita
- **Data:** 2026-09-28
- **Componentes:** AUDIO, THIRD-PARTY, PLAYLIST

## Contexto

O player precisa decodificar MP3, FLAC, WAV e OGG Vorbis, enviar à saída do Windows com fallback e aplicar
filtros de EQ, sem DLLs extras.

## Decisão

[miniaudio](https://miniaud.io) (header único; WASAPI com fallback DirectSound/WinMM) e `stb_vorbis` para OGG,
vendorizados em `third_party/` com versão e licença registradas em `third_party/README.md`. A configuração
fica em `src/ma_config.h` e a implementação em uma única unidade (`src/miniaudio_impl.c`).

## Consequências

Atualizar uma biblioteca é substituir o arquivo e registrar a nova versão; os avisos de compilação dentro do
código vendorizado são aceitos e não contam como avisos novos.
