---
name: roadmap-planning
description: Planeja e executa roadmaps, versões e pedidos com vários requisitos usando IDs estáveis, estados explícitos (proposta, aprovada, em andamento, implementada, validada, homologada), dependências e plano vivo, sem transformar proposta em compromisso. Use quando receber uma lista de requisitos, pedirem uma nova versão, uma rodada com vários itens, ou trabalho que leve mais de uma sessão ou envolva vários módulos.
license: MIT
metadata:
  category: Arquitetura
  version: 1.0.0
  scope: reutilizavel
  maintainer: Agentium
  agents: codex, claude, local
---

# Planejamento e execução de roadmap

Adaptada da skill `roadmap-execution` do Agentium (AES 1.0).

## Antes de codar

1. Capture **todos** os requisitos com os IDs do usuário; sem ID → `<versão>-NN`.
2. Registre as atividades em `docs/architecture/registry/roadmap.json` (skill `architecture-registry`):
   `id` estável (`RM-*`), `title`, `version`, `front`, `requirements`, `components`, `dependsOn`, `status`.
3. **Proposta × aprovado**: o que o usuário pediu nasce `planejada`/`aprovada` com `origin: "usuario"`.
   O que você sugere nasce `status: "proposta"`, `origin: "agente"` e só muda com aprovação explícita
   (`approvedBy`). Nunca promova proposta sozinho.
4. Trabalho longo: crie um plano vivo (`docs/plans/<versão>-<tema>.md`) com Propósito, Plano, Progresso datado,
   Descobertas, Decisões e Resultado.

## Durante

- Ordem por dependências (dados → núcleo → contratos → interface → documentação → validação).
- Atualize o `status` da atividade quando ele mudar de fato:
  `em-andamento` → `implementada` (código pronto) → `validada-tecnicamente` (testes/evidência) →
  `homologada-usuario` (só com confirmação do usuário). Use `bloqueada`, `parcial`, `suspensa`, `cancelada`
  quando for o caso, com motivo.
- Progresso numérico só a partir de critérios verificáveis (matriz de requisitos em `requirementReport`); sem
  critério, informe o estado qualitativo. Nunca calcule progresso por commits ou arquivos alterados.
- Descoberta que muda o escopo → registre e pergunte; não descarte requisito sozinho.

## Encerramento

1. Auditoria com a skill `delivery-audit` sobre todos os IDs.
2. Registro arquitetural, documentação e changelog atualizados.
3. Resposta final: feito, matriz resumida, pendências reais. Nada de "concluído" com FAIL ou omissão.
