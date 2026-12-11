---
name: agent-handoff
description: Orienta o agente (Codex, Claude Code ou modelo local) que entrega ou recebe uma atividade em andamento no Agentium — manter checkpoints, suspender em ponto seguro, redigir o relatório de suspensão, retomar a partir do pacote de continuidade agentium.ahp/1 conferindo o estado real, recuperar após falha sem repetir efeitos desconhecidos e não reescrever trabalho concluído. Use quando receber a instrução "[Agentium — suspensão controlada]" ou "[Agentium — retomada de atividade]", ao continuar trabalho iniciado por outro agente, ou ao retomar uma atividade interrompida.
license: MIT
compatibility: Qualquer projeto executado pelo Agentium 2.2 ou superior (Codex, Claude Code ou modelo local).
metadata:
  category: Engenharia
  version: 1.0.0
  scope: reutilizavel
  maintainer: Agentium
  agents: codex, claude, local
  origem: "interna (Agentium 2.2, AHP7; incorpora execution-recovery)"
---

# Handoff e recuperação de atividades

O Agentium (Core) decide **quando** e **para quem** a atividade passa. Você cuida de entregar ou receber o
trabalho sem perder nada. Protocolo: `agentium.ahp/1`
(no repositório do Agentium: `docs/architecture/agent-handoff-protocol.md`).

## Durante o trabalho (manter checkpoints)

- Reporte o plano pelo mecanismo do seu cliente (lista de tarefas/plano). O Core usa esse plano como progresso
  **declarado**.
- Feche etapas em pontos consistentes: arquivo completo, testes rodados e resultado anotado.
- Registre decisões relevantes em uma frase, com motivo. Quem continuar não vê o seu raciocínio.

## Ao receber "[Agentium — suspensão controlada]"

1. Não comece etapas novas. Termine ou interrompa a operação atual sem deixar arquivos pela metade.
2. Não faça commit, push, reset ou limpeza por conta própria.
3. Responda com:
   - o que foi concluído;
   - o que ficou pendente;
   - os arquivos alterados;
   - os testes executados e o resultado;
   - as decisões tomadas;
   - os problemas conhecidos;
   - **a próxima ação exata**.
4. Encerre sua participação. Outro agente continua a partir do pacote.

## Ao receber "[Agentium — retomada de atividade · pacote …]" (ou continuar o trabalho de outro agente)

1. **Confira o estado real antes de agir.** Rode `git status`, `git diff --stat` e o último commit, abra os
   arquivos listados e veja os testes. O pacote traz a proveniência de cada campo: `observado` é fato;
   `declarado` e `inferido` precisam ser confirmados; `nao-verificado` e os `ausentes` precisam ser reconciliados.
2. **Não refaça o que está concluído** e não reverta alterações do agente anterior sem motivo concreto.
3. Se o estado real divergir do pacote, descreva a divergência e siga pelo estado real. Se a dúvida mudar o
   escopo, pergunte ao usuário.
4. Respeite o modo de permissão recebido. Ele nunca é maior que o autorizado para a atividade.
5. Se o pacote disser que a atividade estava **aguardando o usuário**, só confirme que está pronto e aguarde.
6. Continue pela **próxima ação** do pacote e mantenha o plano atualizado.

## Recuperação após falha

- Uma operação cujo resultado é desconhecido (comando interrompido, escrita sem confirmação) **não é repetida às
  cegas**. Primeiro verifique o efeito: o arquivo existe e está completo, a migração foi aplicada, o processo
  ainda roda. Só depois decida.
- Operações com efeito externo (migração, instalação, publicação, servidor remoto) só se repetem se forem
  idempotentes ou se a verificação mostrar que não ocorreram.
- `index.lock` do Git ou processo de outro agente ainda escrevendo: pare e relate. Não apague o lock.

## Nunca

- Inclua senhas, tokens ou chaves privadas em relatórios ou mensagens. O Core remove esses dados do pacote, mas
  também não os escreva.
- Afirme ter lido, testado ou alterado algo que não fez.
- Escreva ao mesmo tempo que outro agente no mesmo escopo sem coordenação do Agentium.
