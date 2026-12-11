# ADR-0003 — MinGW-w64/MSVCRT e alvo Windows 7

- **Status:** Aceita
- **Data:** 2026-09-28
- **Componentes:** BUILD, RUNTIME, ENTRY

## Contexto

O ambiente UCRT64 do MSYS2 depende do Universal CRT, que o Windows 7 só tem com a atualização KB2999226.

## Decisão

Compilar com MinGW-w64 dos ambientes **MINGW64** (x64) e **MINGW32** (x86), que usam `msvcrt.dll`; nunca
UCRT64. `_WIN32_WINNT=0x0601`, Unicode, bibliotecas GCC/C++ estáticas. APIs posteriores ao Windows 7 só por
carga dinâmica com fallback (`src/runtime.*`). A toolchain fica isolada em `.tools/msys64`.

## Consequências

Os ambientes MINGW64/MINGW32 são legados no MSYS2; versões usadas são registradas antes de atualizar
([guia](../DEVELOPMENT.md)). Compilar para o alvo não certifica o Windows 7 (ver ADR-0005).
