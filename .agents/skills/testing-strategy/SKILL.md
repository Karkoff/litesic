---
name: testing-strategy
description: Verificação com evidências proporcional ao trabalho — perfil de testes do projeto com limite de tempo, resultado em JUnit XML em artifacts/tests, ferramenta certa por stack (Vitest, pytest, cargo, CTest, xUnit, Playwright…), protocolo para experimentos e classificação honesta dos resultados. Use ao implementar ou corrigir funcionalidade, criar ou rodar testes, reproduzir defeito, rodar um experimento ou benchmark, preparar uma entrega ou escrever relatório de validação.
license: MIT
metadata:
  category: Qualidade
  version: 1.2.0
  scope: reutilizavel
  maintainer: Agentium
  agents: codex, claude, local
---

# Verificação com evidências

Vale para qualquer projeto: aplicativo, biblioteca, documentação, pesquisa ou experimento. O objetivo é o mesmo:
**afirmar só o que foi verificado, e deixar a verificação reproduzível**. Você executa; o Agentium confere o
resultado por programa (JUnit XML mais novo que a última mudança de código). "Passou" sem o XML não vale.

## 1. Descubra como o projeto verifica

Leia o `AGENTS.md`, o documento de testes do projeto (`testingDoc` no `.agentium/project.json`) e o **perfil de
testes** (`testing` no mesmo arquivo). A ferramenta que o projeto já usa sempre prevalece sobre esta skill.

```json
"testing": {
  "report": "artifacts/tests/junit.xml",
  "levels": {
    "rapido":   { "command": "…", "timeoutSec": 120,  "when": "durante o trabalho e antes de cada commit" },
    "completo": { "command": "…", "timeoutSec": 900,  "when": "fim de tarefa com mudança de código" },
    "e2e":      { "command": "…", "timeoutSec": 3600, "when": "mudança de interface" }
  }
}
```

## 2. Como rodar

- **Use a ferramenta `executar_testes` do Agentium** (servidor MCP `agentium`; nos modelos locais, `run_tests`).
  Ela roda o nível com limite de tempo, encerra a árvore de processos no limite, grava o JUnit em
  `artifacts/tests/` e devolve o resumo. Sem ela, rode o comando do nível com a saída JUnit em `artifacts/tests/`.
- Durante o trabalho, rode os testes afetados; no fim, o nível completo pertinente.
- No máximo **uma** nova tentativa de um teste que falhou; depois, relate. Nada de esperas fixas (`sleep`,
  `wait_for_timeout`): espere por uma condição.
- Não dá para testar (sem hardware, sem credencial, decisão pendente)? Grave `artifacts/tests/result.json` com
  `{"result": "BLOQUEADO", "motivo": "…"}`. Mudança só de documentação não exige teste.
- Nunca teste contra produção nem contra dados reais do usuário; use dados temporários.

## 3. Limites de tempo (obrigatórios)

| Escopo | Limite |
|---|---|
| Por teste | 1 min comum · 5 min integração · 15 min UI/E2E ou GPU |
| Por nível | rápido 2 min · completo 15 min · e2e 60 min (teto absoluto) |
| Por tarefa | 30 min somando as rodadas; depois disso, pare e pergunte ao usuário |

O limite também fica **na configuração do executor**, não só no perfil. Nível que passou do teto: divida, não aumente.

## 4. Ferramenta por stack

| Stack | Unidade / integração | Interface / E2E | Limite por teste e JUnit |
|---|---|---|---|
| Web (JS/TS) | Vitest ou Jest | Playwright | Vitest `testTimeout`, `--reporter=junit --outputFile.junit=…`; Playwright `timeout`, `--reporter=junit`, trace e vídeo `retain-on-failure` |
| Tauri | `cargo test` + Vitest | Playwright pelo CDP do WebView2 (`connectOverCDP`) | nextest `slow-timeout`/`terminate-after` para Rust |
| Electron | Vitest | Playwright `_electron` | idem web |
| Python | pytest + pytest-timeout | Playwright para Python | `timeout` em `[tool.pytest.ini_options]`, `--junitxml=…` |
| C/C++ | GoogleTest ou Catch2 via CTest | — | `TIMEOUT` nos testes, `ctest --timeout`, `--output-junit` |
| .NET | xUnit | FlaUI (WinAppDriver está em manutenção) | `[Fact(Timeout=…)]`, logger JUnit |
| Rust | `cargo test` ou nextest | — | nextest `slow-timeout`, perfil com JUnit |
| Go | `go test` | — | `-timeout`, gotestsum para JUnit |
| Unreal | Automation Test Framework (`UnrealEditor-Cmd -ExecCmds="Automation RunTests …"`) | — | limite do nível; relatório exportado |
| Experimentos | Protocolo da seção 6 | — | — |

Sem JUnit nativo, o executor do Agentium lê os totais da saída (cargo, go, CTest, dotnet, Jest, Vitest, pytest) e
grava um JUnit de resumo; código de saída diferente de zero sempre conta como falha.

## 5. Proporcionalidade

| Trabalho | Mínimo exigido |
|---|---|
| Texto, documentação | Links e formatação conferidos |
| Função pura, regra de negócio | Teste unitário: caso normal, limite e erro |
| Persistência, migração | Banco temporário + migração sobre dados existentes |
| Integração com processo ou serviço externo | Teste de contrato ou ensaio real em ambiente de laboratório |
| Interface | Execução no app real, estados vazio/erro/carregando, temas e tamanhos, capturas |
| Correção de defeito | Teste que falhava antes e passa depois |
| Experimento, benchmark, pesquisa | Protocolo da seção 6 |

## 6. Experimentos e projetos sem implementação

1. **Hipótese e critério antes de rodar**: o que se espera medir e o que conta como sucesso ou fracasso.
2. **Ambiente registrado**: versões, hardware (CPU/GPU/VRAM), parâmetros, sementes, dados de entrada.
3. **Medições com unidade e repetição**: mais de uma execução quando houver variância; informe média e dispersão.
4. **Resultado bruto preservado** (arquivo de saída, log, tabela) e conclusão separada da observação.
5. **Resultado negativo também é resultado**: registre o que não funcionou e por quê.
6. Sem dado, escreva "sem dado". Nunca estime um número e o apresente como medido.

## 7. Evidência e classificação

- Evidências em `artifacts/tests/` (fora do Git); cite-as onde o resultado é declarado (relatório, CHANGELOG,
  `evidence` da atividade no registro). O Agentium mantém as 3 últimas execuções, as falhas por 14 dias e o que
  for citado em documentação; o resto sai sozinho depois de 7 dias.
- PASS (executado e comprovado) · PARCIAL · FAIL · BLOQUEADO · NÃO APLICÁVEL. Não testado não é PASS; simulação é
  declarada como simulação; não marque "homologado pelo usuário" sem a confirmação dele.
