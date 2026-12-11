---
name: architecture-registry
description: Mantém o Architecture Registry do projeto (docs/architecture/registry — componentes com IDs estáveis, hierarquia, dependências, roadmap, versões e eventos) durante o próprio desenvolvimento, para que organograma, roadmap e linha do tempo do Agentium se atualizem sozinhos. Use ao criar, renomear, mover, dividir ou descontinuar sistema, módulo, serviço, worker ou componente; ao introduzir dependência entre componentes; ao concluir, validar ou homologar uma atividade do roadmap; ao registrar decisão arquitetural; e antes de declarar uma implementação concluída.
license: MIT
compatibility: Qualquer linguagem. O script opcional exige Node.js 18+ (sem dependências); sem Node, edite os JSON seguindo references/schema.md.
metadata:
  category: Arquitetura
  version: 1.0.0
  scope: reutilizavel
  maintainer: Agentium
  agents: codex, claude, local
---

# Architecture Registry

O registro é a **fonte de verdade** da arquitetura do projeto: arquivos JSON versionados no Git, legíveis sem o
Agentium. O Agentium apenas os lê, valida, observa e desenha (organograma, roadmap, linha do tempo). Se você mudou a
arquitetura e não registrou, o mapa fica errado e a auditoria aponta **omissão**.

## Onde fica

```
docs/architecture/registry/components.json   componentes (obrigatório)
docs/architecture/registry/roadmap.json      frentes, marcos e atividades (opcional)
docs/architecture/registry/versions.json     versões (opcional)
docs/architecture/registry/events.json       eventos explícitos: validação, homologação… (opcional)
docs/decisions/NNNN-titulo.md                decisões (ADR em Markdown)
```

Outro local só se `.agentium/project.json` declarar `registryDir`/`decisionsDir`. Esquema completo:
[references/schema.md](references/schema.md).

## Quando registrar (durante a tarefa, não depois)

| Mudança no código | Ação no registro |
|---|---|
| Novo sistema/módulo/serviço/worker/componente | **Registrar componente** (id estável, `parent`, `paths`, `responsibility`) |
| Componente passou a usar outro | **Registrar dependência** (`dependsOn`) |
| Responsabilidade, pasta ou hierarquia mudou | **Atualizar componente** |
| Implementação concluída, testada ou homologada | **Atualizar estado** + evidência |
| Componente substituído ou removido do código | **Descontinuar** (nunca apagar o id) |
| Decisão difícil de reverter | **Registrar decisão** (ADR) e citar em `decisions` |
| Atividade do roadmap avançou | Atualizar `status` da atividade (e `evidence`) |

Ajustes internos sem efeito arquitetural (correção pontual, refatoração dentro do mesmo módulo) não exigem
registro.

## Procedimentos

Com Node disponível, prefira o script (escrita atômica, valida antes de gravar e recusa conflito com outra edição
concorrente). Sem Node, edite o JSON à mão mantendo a formatação e valide depois.

```bash
S=.agents/skills/architecture-registry/scripts/registry.mjs   # ou .claude/skills/...
node $S add-component --id BILLING --name "Faturamento" --kind modulo --parent APP \
     --responsibility "Emite e concilia cobranças" --paths src/billing --depends-on CORE
node $S update-component --id BILLING --set version=1.1.0 --set "summary=Cobrança recorrente"
node $S add-dependency --id BILLING --on PAYMENTS
node $S set-state --id BILLING --implementation implementado --homologation validado-tecnicamente --evidence tests/billing.test.ts
node $S deprecate --id LEGACY-BILLING --reason "Substituído por BILLING"
node $S link-activity --activity RM-12 --component BILLING
node $S add-event --type validacao --title "Testes de faturamento" --components BILLING --evidence tests/billing.test.ts
node $S validate            # erros saem com código 1
```

Regras de conteúdo:

1. **IDs permanentes**: maiúsculas, dígitos e hífens (`CMP-BILLING`, `BILLING`). Nunca renomeie nem reutilize;
   componente removido do código vira `implementation: "descontinuado"`.
2. **Hierarquia** por `parent` (um pai). Relações cruzadas vão em `dependsOn` — não duplique componentes.
3. `kind` é livre e só o necessário (aplicacao, sistema, subsistema, modulo, servico, worker, engine, manager,
   adapter, runtime, biblioteca, componente, infraestrutura). Projeto simples pode ter só aplicação + módulos.
4. `paths` aponta pastas/arquivos reais; é assim que o Agentium associa commits e detecta arquivos sem dono.
5. **Comprovado × inferido**: o que você verificou vai como fato; o que deduziu sem verificar leva
   `"provenance": { "source": "inferido", "basis": "..." }`. Homologação `validado-tecnicamente` ou
   `homologado-usuario` exige `evidence` existente; `homologado-usuario` só com confirmação explícita do usuário.
6. **Roadmap**: atividade proposta por agente nasce `status: "proposta"`, `origin: "agente"`; só o usuário aprova
   (`approvedBy`). Não marque progresso sem critério: o percentual vem da matriz de requisitos
   (`requirementReport`), não de contagem de commits.
7. **Commits**: inclua trailers quando souber os IDs (não reescreva commits antigos):

```
feat(billing): emite cobrança recorrente

Architecture: BILLING, PAYMENTS
Task: RM-12
Roadmap: 2.1
```

## Antes de concluir

1. `node <script> validate` sem erros (ids, referências, ciclos, caminhos, estados, evidências, matriz).
2. Todo arquivo novo pertence a algum componente (`paths`) ou a `coverage.exclude` (testes, ativos…).
3. Estados refletem a realidade: implementado ≠ validado ≠ homologado.
4. Se não conseguir registrar (sem permissão de escrita, dúvida de modelagem), diga isso no relatório final em
   vez de omitir — a auditoria do Agentium vai acusar a lacuna de qualquer forma.
