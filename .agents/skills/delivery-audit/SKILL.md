---
name: delivery-audit
description: Audita uma entrega contra os requisitos com matriz de rastreabilidade (Requisito | Descrição | Implementação | Evidência | Resultado | Pendência) e classificação PASS/FAIL/PARCIAL/BLOQUEADO/NÃO APLICÁVEL, sem omitir itens. Use antes de declarar uma versão, roadmap ou tarefa de várias etapas como concluída, ao escrever relatório de implementação ou homologação, ao revisar a entrega de outro agente ou quando perguntarem "o que falta?".
license: MIT
metadata:
  category: Qualidade
  version: 1.0.0
  scope: reutilizavel
  maintainer: Agentium
  agents: codex, claude, local
---

# Auditoria de entrega

Adaptada da skill `implementation-audit` do Agentium (AES 1.0) para qualquer projeto.

## Procedimento

1. **Liste todos os requisitos** com os IDs do pedido original (não renomeie). Sem ID → `<versão>-NN`.
   Inclua os itens transversais: diretrizes do projeto (`AGENTS.md`), documentação e publicação.
2. **Para cada requisito**, procure a implementação real (arquivo, função, comando) e a evidência real
   (teste nomeado e sua saída, captura, relatório, log). Código escrito não é evidência de funcionamento.
3. **Classifique** com uma única palavra:

   | Classe | Quando |
   |---|---|
   | PASS | Executado e comprovado; evidência citada |
   | PARCIAL | Parte comprovada; o restante descrito em Pendência |
   | FAIL | Executado e não funciona |
   | BLOQUEADO | Depende de algo externo (login, hardware, decisão); diga o desbloqueio |
   | NÃO APLICÁVEL | Não se aplica; justifique |

4. **Monte a matriz** (o Agentium lê a coluna `Requisito` para calcular o progresso comprovado do roadmap):

   ```markdown
   | Requisito | Descrição | Implementação | Evidência | Resultado | Pendência |
   |---|---|---|---|---|---|
   | FAT1 | Emitir cobrança | `src/billing/emit.ts` | `tests/billing.test.ts` (12 passed) | PASS | — |
   ```

5. **Confira a cobertura**: todo ID aparece exatamente uma vez. Com o registro arquitetural, aponte a matriz em
   `requirementReport` da atividade e rode a validação (skill `architecture-registry`): requisito omitido, repetido
   ou fora do registro vira erro.
6. **Arquitetura**: confirme que componentes criados/alterados estão no registro (ids, `paths`, estados). Arquivo
   novo sem componente é omissão.

## Regras

- Não testado não é PASS. "Compilou" não é homologação de interface.
- Distinga implementado · validado tecnicamente · homologado pelo usuário.
- Resultado diferente de PASS sempre tem justificativa e responsável na Pendência.
- Relatórios históricos não são reescritos; correções entram como nota datada.
