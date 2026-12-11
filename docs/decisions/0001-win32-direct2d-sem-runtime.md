# ADR-0001 — UI em C++17 + Win32 + Direct2D/DirectWrite, sem runtime extra

- **Status:** Aceita
- **Data:** 2026-09-28
- **Componentes:** APP, UI-RENDER, UI-PLAYER, UI-PLAYLIST, UI-EQ

## Contexto

O LiteSic deve ser um `.exe` único que rode do Windows 7 ao 11, em x86 e x64, sem instalar .NET, VC++
Redistributable ou Qt. O plano original usava GDI; a modernização visual (2026-10-11) exigiu antialiasing,
temas e escala DPI.

## Decisão

C++17 com Win32 API. Renderização com Direct2D 1.0 e DirectWrite (nativos desde o Windows 7); GDI apenas
como fallback. Proibidos Qt, WinUI, .NET, MFC ou qualquer framework que exija runtime.

## Consequências

Binário estático pequeno e sem dependências; todo controle é desenhado à mão (acessibilidade via MSAA em
`ui_accessibility`). Ver [plano](../architecture/PLANO-VSCODE.md) e [temas](../THEMES.md).
