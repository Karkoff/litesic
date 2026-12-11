# ADR-0006 — Saídas de execução separadas dos artefatos internos

- **Status:** Aceita
- **Data:** 2026-10-12
- **Componentes:** BUILD, PACKAGING

## Decisão

`build/<64|32>/<release|debug>/` contém só `LiteSic.exe` e `locales/`. Objetos, testes, probes, logs e a
identificação da build (`identity/build.json`, com commit, hashes e compilador) ficam em
`build/internal/<arq>/<config>/`. `make clean` remove só saídas conhecidas da variante.

## Consequências

Pacotes partem de uma pasta limpa; variantes não misturam objetos.
[Relatório](../reports/CLEAN-RUNTIME-2026-10-12.md).
