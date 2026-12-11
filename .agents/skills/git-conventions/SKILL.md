---
name: git-conventions
description: Organiza commits, branches e versões com mensagens claras, commits temáticos e trailers de rastreabilidade (Architecture, Task, Roadmap) que ligam cada commit aos componentes e atividades do registro arquitetural, sem versionar segredos, caches ou binários grandes. Use quando for commitar, criar branch, versionar, publicar release ou preparar o encerramento de uma entrega.
license: MIT
metadata:
  category: Git
  version: 1.0.0
  scope: reutilizavel
  maintainer: Agentium
  agents: codex, claude, local
---

# Convenções de Git

Adaptada da skill `git-release-management` do Agentium (AES 1.0).

## Commits

1. **Só com pedido do usuário** (ou autorização permanente registrada nas instruções do projeto).
2. Commits temáticos: um assunto por commit (núcleo, interface, documentação…). Não misture formatação com
   mudança de comportamento.
3. Mensagem: linha de assunto no imperativo (≤ 72 caracteres), corpo explicando o porquê, e **trailers** quando os
   IDs forem conhecidos:

   ```
   feat(billing): emite cobrança recorrente

   Explica a motivação e o efeito observável.

   Architecture: BILLING, PAYMENTS
   Task: RM-12
   Roadmap: 2.1
   ```

   `Architecture` lista ids de componentes do registro; `Task`, atividades; `Roadmap`, a versão. Commits antigos
   não são reescritos; sem trailer, ferramentas só podem **sugerir** associações pelos arquivos alterados.
4. Nunca versionar: credenciais, `.env`, tokens, caches, modelos (`*.gguf`, `*.safetensors`), binários grandes,
   runtimes, dados pessoais. Confira `git status` e `git diff --cached` antes de commitar.
5. Nunca usar `--no-verify`, `--force` em branch compartilhada ou reescrever histórico publicado sem pedido.

## Versões

- SemVer em todos os manifestos do projeto (ex.: `package.json`, `Cargo.toml`, `pyproject.toml`) na mesma
  mudança; registre a versão em `docs/architecture/registry/versions.json` e no `CHANGELOG.md`.
- Tag/release só depois das verificações do projeto passarem; confirme o resultado da CI.
