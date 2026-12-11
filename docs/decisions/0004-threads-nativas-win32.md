# ADR-0004 — Threads nativas Win32 e callback de áudio sem bloqueio

- **Status:** Aceita
- **Data:** 2026-09-28
- **Componentes:** AUDIO, EQ-DSP, PLAYLIST, I18N

## Contexto

`std::thread`/`std::mutex` no MinGW dependem de `winpthread`. O callback do miniaudio roda numa thread de
tempo real: bloquear ou alocar ali gera falhas audíveis.

## Decisão

Usar `CreateThread` e `CRITICAL_SECTION`; proibidos `std::thread`, `std::mutex` e `std::condition_variable`.
O callback de áudio nunca trava, aloca nem toca em janelas — só `PostMessage` para a UI. O EQ troca
coeficientes por slots de propriedade exclusiva (produtor UI, consumidor áudio); um único worker faz E/S de
disco da playlist com fila limitada.

## Consequências

Mais código de sincronização manual, porém sem dependência de runtime e com tempo real previsível.
