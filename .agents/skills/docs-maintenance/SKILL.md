---
name: docs-maintenance
description: Mantém README, documentação técnica, ADRs, CHANGELOG (Keep a Changelog) e índice de documentos coerentes com o código, com links válidos e sem duplicar fatos que já têm fonte estruturada (registro arquitetural). Use ao concluir funcionalidade, mudar comportamento, comando, configuração ou dependência, ao tomar decisão arquitetural e ao encontrar documentação desatualizada.
license: MIT
metadata:
  category: Arquitetura
  version: 1.0.0
  scope: reutilizavel
  maintainer: Agentium
  agents: codex, claude, local
---

# Manutenção de documentação

Adaptada da skill `technical-documentation` do Agentium (AES 1.0).

## O que atualizar na mesma entrega

| Mudou… | Atualize |
|---|---|
| Comportamento visível | README ou guia do usuário + `CHANGELOG.md` (seção Unreleased) |
| Componente, dependência, responsabilidade | Registro arquitetural (skill `architecture-registry`) e o documento do componente |
| Decisão difícil de reverter | Nova ADR em `docs/decisions/NNNN-titulo.md` (Status, Data, Componentes) |
| Comando, API, evento, configuração | Documento de contratos/configuração do projeto |
| Dependência de terceiros | Registro de licenças do projeto |

## Regras

- **Uma fonte por fato.** Listas de componentes, estados e versões vivem no registro estruturado; documentos
  narrativos explicam e linkam, não copiam tabelas que vão divergir.
- Documentação no idioma definido pelas instruções do projeto; termos técnicos consistentes.
- Links relativos e válidos; nada de caminhos absolutos da máquina local nem dados pessoais.
- Relatórios históricos não são reescritos; correções entram como nota datada.
- Documento curto e útil vence documento longo e genérico: proporcional à complexidade do projeto.
