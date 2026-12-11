# Esquema do Architecture Registry (v2)

Arquivos JSON em UTF-8. Campos desconhecidos são preservados e ignorados pelo Agentium. O esquema v1 (sem
`parent`/`kind`) continua válido.

## components.json — `agentium.registry.components/2`

```json
{
  "schema": "agentium.registry.components/2",
  "updated": "2026-12-08",
  "coverage": { "exclude": ["tests", "docs", "public"] },
  "components": [
    {
      "id": "BILLING",
      "name": "Faturamento",
      "kind": "modulo",
      "parent": "APP",
      "responsibility": "Emite e concilia cobranças.",
      "summary": "Texto curto para o cartão (opcional).",
      "responsibilities": ["Emitir cobrança", "Conciliar pagamentos"],
      "version": "1.0.0",
      "icon": "receipt",
      "paths": ["src/billing"],
      "docs": ["docs/billing.md"],
      "dependsOn": ["CORE"],
      "externalDependencies": ["Stripe API"],
      "implementation": "implementado",
      "homologation": { "state": "validado-tecnicamente", "evidence": ["tests/billing.test.ts"], "note": "" },
      "decisions": ["ADR-0003"],
      "activities": ["RM-12"],
      "since": "1.0.0",
      "skills": ["architecture-registry"],
      "provenance": { "source": "declarado", "by": "agente", "at": "2026-12-08T10:00:00Z" },
      "updated": "2026-12-08"
    }
  ]
}
```

| Campo | Obrigatório | Regra |
|---|---|---|
| `id` | sim | Único, permanente, sem espaços |
| `name`, `responsibility` | sim | Texto |
| `kind` | não | Livre; `aplicacao`, `sistema`, `subsistema`, `camada`, `dominio`, `grupo` são agrupadores (podem não ter `paths`) |
| `parent` | não | Id existente; sem ciclos. Ausente = raiz |
| `paths` | recomendado | Caminhos existentes, relativos à raiz, com `/` |
| `dependsOn` | não | Ids existentes; não a si mesmo |
| `implementation` | sim | `planejado` · `em-desenvolvimento` · `parcial` · `implementado` · `contrato-reservado` · `descontinuado` |
| `homologation.state` | sim | `pendente` · `parcial` · `validado-tecnicamente` · `homologado-usuario` · `nao-aplicavel` |
| `homologation.evidence` | se validado/homologado | Arquivos existentes |
| `since` | não | Id de `versions.json` |
| `decisions` | não | Ids de ADR (`ADR-0003`) |
| `provenance.source` | não | `declarado` (verificado) ou `inferido` (precisa de revisão) |

## roadmap.json — `agentium.registry.roadmap/2`

```json
{
  "schema": "agentium.registry.roadmap/2",
  "fronts": [{ "id": "AAX", "title": "Architecture Explorer", "version": "2.1.0" }],
  "milestones": [{ "id": "M-2-1", "title": "2.1 publicada", "version": "2.1.0", "status": "planejada" }],
  "activities": [
    {
      "id": "RM-12",
      "title": "Faturamento recorrente",
      "status": "em-andamento",
      "version": "2.1.0",
      "front": "AAX",
      "milestone": "M-2-1",
      "origin": "usuario",
      "requirements": ["FAT1", "FAT2"],
      "components": ["BILLING"],
      "dependsOn": ["RM-10"],
      "evidence": [],
      "requirementReport": "docs/reports/faturamento.md"
    }
  ]
}
```

Estados (`status`): `proposta` · `planejada` · `aprovada` · `em-andamento` · `bloqueada` · `parcial` ·
`implementada` · `validada-tecnicamente` · `homologada-usuario` · `suspensa` · `cancelada` (legados aceitos:
`concluida`, `pendente`, `descartada`).

- `origin: "agente"` exige `approvedBy` para sair de `proposta`.
- `requirementReport`: relatório Markdown com tabela de colunas `Requisito` e `Resultado`
  (`PASS`/`FAIL`/`PARCIAL`/`BLOQUEADO`/`NÃO APLICÁVEL`). Todo id de `requirements` aparece uma vez — o progresso
  comprovado vem dessa tabela.

## versions.json — `agentium.registry.versions/1`

`{ "versions": [{ "id": "2.1.0", "title": "…", "date": "2026-12-08", "status": "em-andamento", "note": "…",
"commits": ["abc1234"], "docs": ["CHANGELOG.md"] }] }` — `status`: `proposta` · `planejada` · `em-andamento` ·
`publicada` · `suspensa` · `cancelada`.

## events.json — `agentium.registry.events/1`

Eventos que não se deduzem do Git (o Agentium já deriva criação, dependência, estado e versão dos commits do
registro):

`{ "events": [{ "date": "2026-12-08T14:00:00Z", "type": "homologacao", "title": "…", "components": ["BILLING"],
"version": "2.1.0", "agent": "Claude Code", "evidence": ["docs/validation/x.md"], "commit": "abc1234" }] }`

`type`: `criacao` · `responsabilidade` · `dependencia` · `versao` · `funcionalidade` · `correcao` · `decisao` ·
`validacao` · `homologacao` · `descontinuacao`. Sem data verificável, não registre o evento.

## ADR (docs/decisions/NNNN-titulo.md)

```markdown
# ADR-0003 — Título da decisão

- **Status:** Proposta | Aceita | Substituída por ADR-000X
- **Data:** 2026-12-08
- **Componentes:** BILLING, PAYMENTS
```

## Autoridade

| Informação | Fonte editável | Projeção (somente leitura) |
|---|---|---|
| Componentes, hierarquia, dependências | `components.json` | Organograma, SQLite do Agentium |
| Roadmap, versões, eventos explícitos | `roadmap.json`, `versions.json`, `events.json` | Roadmap visual, linha do tempo |
| Decisões | ADR em Markdown | Painel do componente |
| Tarefas, sessões e seus vínculos | Agentium (SQLite) | Painel do componente |
| Histórico | Git | Linha do tempo |
