#!/usr/bin/env node
// Architecture Registry — procedimentos e validação (Node 18+, sem dependências). Parte da skill portátil
// `architecture-registry`. As regras de validação são as mesmas do núcleo do Agentium (src-tauri/src/arch/validate.rs);
// os casos em tests/fixtures/registry do Agentium garantem que concordem.
//
//   node registry.mjs validate [--root <dir>] [--json] [--no-paths]
//   node registry.mjs add-component --id X --name N --responsibility R [--kind k] [--parent P] [--paths a,b]
//                                   [--depends-on A,B] [--version v] [--summary s] [--inferred "base"]
//   node registry.mjs update-component --id X --set campo=valor [--set ...]
//   node registry.mjs add-dependency --id X --on Y
//   node registry.mjs set-state --id X [--implementation estado] [--homologation estado] [--evidence a,b]
//   node registry.mjs deprecate --id X --reason "..."
//   node registry.mjs link-activity --activity RM-X --component X
//   node registry.mjs add-event --type t --title T [--components A,B] [--evidence a] [--version v] [--agent nome]
//   node registry.mjs audit [--since <commit>] [--json]   (omissões: arquivos novos fora de qualquer componente)
// Escrita atômica (arquivo temporário + renomeação) com verificação de concorrência: se o arquivo mudar entre a
// leitura e a gravação, nada é gravado e o comando falha (refaça a operação sobre o estado novo).
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const IMPLEMENTATION = ['implementado', 'parcial', 'planejado', 'contrato-reservado', 'descontinuado', 'em-desenvolvimento'];
export const HOMOLOGATION = ['homologado-usuario', 'validado-tecnicamente', 'parcial', 'pendente', 'nao-aplicavel'];
export const ACTIVITY = ['proposta', 'planejada', 'aprovada', 'em-andamento', 'bloqueada', 'parcial', 'implementada', 'validada-tecnicamente', 'homologada-usuario', 'suspensa', 'cancelada', 'concluida', 'pendente', 'descartada'];
export const VERSION = ['publicada', 'em-andamento', 'planejada', 'proposta', 'suspensa', 'cancelada'];
export const EVENT_KINDS = ['criacao', 'responsabilidade', 'dependencia', 'versao', 'funcionalidade', 'correcao', 'decisao', 'validacao', 'homologacao', 'descontinuacao'];
const GROUP_KINDS = ['aplicacao', 'sistema', 'subsistema', 'camada', 'dominio', 'grupo'];
const ACTIVE = ['aprovada', 'em-andamento', 'bloqueada', 'parcial'];
const DONE = ['implementada', 'validada-tecnicamente', 'homologada-usuario', 'concluida'];
const PROVEN = ['validado-tecnicamente', 'homologado-usuario'];

const text = (p) => readFileSync(p, 'utf8').replace(/^﻿/, '');

/** Diretórios do registro e das decisões de um projeto. */
export function locate(root) {
  let cfg = {};
  const cfgFile = join(root, '.agentium', 'project.json');
  if (existsSync(cfgFile)) { try { cfg = JSON.parse(text(cfgFile)); } catch { /* configuração inválida: padrões */ } }
  return { dir: (cfg.registryDir ?? 'docs/architecture/registry').replace(/\\/g, '/'), decisions: (cfg.decisionsDir ?? 'docs/decisions').replace(/\\/g, '/') };
}

function readJson(file, name, issues) {
  if (!existsSync(file)) return { value: null, raw: null };
  const raw = text(file);
  if (/^<{7} /m.test(raw)) { issues.push(issue('erro', 'conflito-merge', `${name}: conflito de merge não resolvido.`, name)); return { value: null, raw }; }
  try { return { value: JSON.parse(raw), raw }; }
  catch (e) { issues.push(issue('erro', 'json-invalido', `${name}: JSON inválido: ${e.message}`, name)); return { value: null, raw }; }
}

function issue(severity, code, message, file, component) {
  const i = { severity, code, message };
  if (file) i.file = file;
  if (component) i.component = component;
  return i;
}

/** Lê as ADRs (# ADR-NNNN — Título, **Status:**, **Data:**, **Componentes:**). */
export function readDecisions(root, rel) {
  const dir = join(root, rel);
  if (!existsSync(dir)) return [];
  const out = [];
  for (const name of readdirSync(dir).sort()) {
    if (!name.toLowerCase().endsWith('.md') || name.toLowerCase() === 'readme.md') continue;
    const t = text(join(dir, name));
    const h = /^#\s+ADR-(\d+)\s*[—–:-]?\s*(.*)$/m.exec(t);
    const num = /^(\d+)/.exec(name)?.[1];
    const id = h ? `ADR-${h[1]}` : num ? `ADR-${num}` : null;
    if (!id) continue;
    const field = (k) => new RegExp(`^\\s*[-*]?\\s*\\*{0,2}${k}:\\*{0,2}\\s*(.+)$`, 'mi').exec(t)?.[1]?.trim();
    out.push({ id, title: h?.[2]?.trim() ?? name, status: field('Status') ?? 'Desconhecido', date: field('Data') ?? field('Date') ?? null,
      components: (field('Componentes') ?? field('Components') ?? '').split(/[,\s]+/).map((s) => s.replace(/`/g, '')).filter(Boolean), path: `${rel}/${name}` });
  }
  return out;
}

export function loadRegistry(root) {
  const { dir, decisions } = locate(root);
  const issues = [];
  const base = join(root, dir);
  const comps = readJson(join(base, 'components.json'), 'components.json', issues);
  const road = readJson(join(base, 'roadmap.json'), 'roadmap.json', issues);
  const vers = readJson(join(base, 'versions.json'), 'versions.json', issues);
  const evs = readJson(join(base, 'events.json'), 'events.json', issues);
  return {
    root, dir, decisionsDir: decisions, loadIssues: issues, present: comps.raw !== null,
    components: comps.value?.components ?? [], coverage: comps.value?.coverage?.exclude ?? [],
    roadmap: { fronts: road.value?.fronts ?? [], milestones: road.value?.milestones ?? [], activities: road.value?.activities ?? [] },
    versions: vers.value?.versions ?? [], events: evs.value?.events ?? [], decisions: readDecisions(root, decisions),
  };
}

const exists = (root, rel) => existsSync(join(root, String(rel).split('#')[0]));

/** Relatório Markdown → [[requisito, resultado]] das tabelas com coluna "Requisito". */
export function reportRows(file) {
  if (!existsSync(file)) return null;
  const lines = text(file).replace(/\r\n/g, '\n').split('\n');
  const cells = (l) => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.replace(/\*\*/g, '').replace(/`/g, '').trim());
  const rows = [];
  let fence = false;
  for (let i = 0; i < lines.length - 1; i++) {
    if (/^\s*```/.test(lines[i])) fence = !fence;
    if (fence || !/^\s*\|/.test(lines[i]) || !/^\s*\|?\s*:?-{3,}/.test(lines[i + 1])) continue;
    const h = cells(lines[i]).map((x) => x.toLowerCase());
    const ir = h.indexOf('requisito');
    const ires = h.indexOf('resultado');
    let j = i + 2;
    for (; j < lines.length && /^\s*\|/.test(lines[j]); j++) if (ir >= 0) { const c = cells(lines[j]); rows.push([c[ir] ?? '', ires >= 0 ? c[ires] ?? '' : '']); }
    i = j - 1;
  }
  return rows;
}

export function coverage(requirements, rows) {
  const expected = new Set(requirements);
  const counts = new Map();
  for (const id of rows) counts.set(id, (counts.get(id) ?? 0) + 1);
  return {
    missing: [...expected].filter((id) => !counts.has(id)),
    duplicate: [...counts].filter(([, n]) => n > 1).map(([id]) => id),
    unexpected: [...counts.keys()].filter((id) => !expected.has(id)),
  };
}

/** Validação (mesmos códigos do núcleo Rust). */
export function validateRegistry(reg, { checkPaths = true } = {}) {
  const out = [...reg.loadIssues];
  const C = 'components.json';
  const ids = new Map();
  const versions = new Set(reg.versions.map((v) => v.id));
  const adrs = new Set(reg.decisions.map((d) => d.id.toUpperCase()));
  for (const c of reg.components) {
    if (!String(c.id ?? '').trim()) { out.push(issue('erro', 'id-ausente', `Componente "${c.name}" sem id.`, C)); continue; }
    if (/\s/.test(c.id)) out.push(issue('erro', 'id-invalido', `Id com espaços: "${c.id}".`, C, c.id));
    if (ids.has(c.id)) out.push(issue('erro', 'id-duplicado', `Id repetido: ${c.id}.`, C, c.id));
    ids.set(c.id, c);
  }
  for (const c of reg.components) {
    if (!String(c.id ?? '').trim()) continue;
    const add = (sev, code, msg) => out.push(issue(sev, code, msg, C, c.id));
    if (!String(c.name ?? '').trim()) add('erro', 'campo-ausente', `${c.id}: campo obrigatório ausente: name.`);
    if (!String(c.responsibility ?? '').trim()) add('erro', 'campo-ausente', `${c.id}: campo obrigatório ausente: responsibility.`);
    if (!IMPLEMENTATION.includes(c.implementation)) add('erro', 'estado-invalido', `${c.id}: implementation inválido: "${c.implementation}".`);
    const hs = c.homologation?.state;
    if (!HOMOLOGATION.includes(hs)) add('erro', 'estado-invalido', `${c.id}: homologation.state inválido: "${hs}".`);
    if (c.parent !== undefined && c.parent !== null) {
      if (c.parent === c.id) add('erro', 'ciclo-hierarquia', `${c.id} é pai de si mesmo.`);
      else if (!ids.has(c.parent)) add('erro', 'orfao', `${c.id}: parent desconhecido (${c.parent}); o componente ficaria órfão.`);
    }
    for (const d of c.dependsOn ?? []) {
      if (d === c.id) add('erro', 'dependencia-invalida', `${c.id} depende de si mesmo.`);
      else if (!ids.has(d)) add('erro', 'referencia-inexistente', `${c.id}: dependsOn desconhecido: ${d}.`);
      else if (ids.get(d).implementation === 'descontinuado' && c.implementation !== 'descontinuado') add('aviso', 'descontinuado-ativo', `${c.id} depende de ${d}, que está descontinuado.`);
    }
    const group = GROUP_KINDS.includes(c.kind);
    if (!(c.paths ?? []).length && !group && !['planejado', 'contrato-reservado'].includes(c.implementation)) add('aviso', 'caminhos-ausentes', `${c.id}: nenhum caminho associado (paths).`);
    if (checkPaths) {
      for (const p of c.paths ?? []) if (!exists(reg.root, p)) add('erro', 'caminho-invalido', `${c.id}: caminho inexistente: ${p}.`);
      for (const p of c.docs ?? []) if (!exists(reg.root, p)) add('erro', 'caminho-invalido', `${c.id}: documento inexistente: ${p}.`);
      for (const p of c.homologation?.evidence ?? []) if (!exists(reg.root, p)) add('erro', 'evidencia-inexistente', `${c.id}: evidência inexistente: ${p}.`);
    }
    if (PROVEN.includes(hs) && !(c.homologation?.evidence ?? []).length) add('erro', 'evidencia-ausente', `${c.id}: homologação "${hs}" sem evidência.`);
    if (['planejado', 'contrato-reservado'].includes(c.implementation) && PROVEN.includes(hs)) add('erro', 'estado-incompativel', `${c.id}: ${c.implementation} não pode estar "${hs}".`);
    if (c.since && versions.size && !versions.has(c.since)) add('erro', 'referencia-inexistente', `${c.id}: since aponta versão desconhecida: ${c.since}.`);
    if (reg.decisions.length) for (const d of c.decisions ?? []) if (!adrs.has(String(d).toUpperCase())) add('aviso', 'referencia-inexistente', `${c.id}: decisão não encontrada em ${reg.decisionsDir}: ${d}.`);
  }
  for (const c of reg.components) {
    const seen = new Set();
    let cur = c.parent;
    while (cur) {
      if (cur === c.id || seen.has(cur)) { out.push(issue('erro', 'ciclo-hierarquia', `Ciclo na hierarquia a partir de ${c.id}.`, C, c.id)); break; }
      seen.add(cur);
      cur = ids.get(cur)?.parent;
    }
    const p = c.parent ? ids.get(c.parent) : null;
    if (p && p.implementation === 'descontinuado' && c.implementation !== 'descontinuado') out.push(issue('aviso', 'descontinuado-ativo', `${c.id} está ativo sob ${p.id} (descontinuado).`, C, c.id));
  }
  const cyc = dependencyCycle(reg.components);
  if (cyc) out.push(issue('aviso', 'ciclo-dependencia', `Ciclo de dependências: ${cyc.join(' → ')}.`, C));
  const roots = reg.components.filter((c) => !c.parent).length;
  if (roots > 1 && reg.components.some((c) => c.parent)) out.push(issue('info', 'varias-raizes', `${roots} componentes sem parent; o organograma os agrupa sob o projeto.`, C));

  const R = 'roadmap.json';
  const acts = new Map();
  for (const a of reg.roadmap.activities) {
    if (!String(a.id ?? '').trim() || acts.has(a.id)) out.push(issue('erro', 'id-duplicado', `Atividade sem id ou repetida: "${a.id}".`, R));
    acts.set(a.id, a);
  }
  const fronts = new Set(reg.roadmap.fronts.map((f) => f.id));
  for (const a of reg.roadmap.activities) {
    const add = (sev, code, msg, file = R) => out.push(issue(sev, code, msg, file));
    if (!String(a.title ?? '').trim()) add('erro', 'campo-ausente', `${a.id}: title ausente.`);
    if (!ACTIVITY.includes(a.status)) add('erro', 'estado-invalido', `${a.id}: status inválido: "${a.status}".`);
    if (a.version && !versions.has(a.version)) add('erro', 'referencia-inexistente', `${a.id}: versão desconhecida: ${a.version}.`);
    if (a.front && fronts.size && !fronts.has(a.front)) add('aviso', 'referencia-inexistente', `${a.id}: frente desconhecida: ${a.front}.`);
    for (const c of a.components ?? []) {
      if (!ids.has(c)) add('erro', 'referencia-inexistente', `${a.id}: componente desconhecido: ${c}.`);
      else if (ids.get(c).implementation === 'descontinuado' && ACTIVE.includes(a.status)) add('aviso', 'descontinuado-ativo', `${a.id}: atividade ativa sobre componente descontinuado ${c}.`);
    }
    for (const d of a.dependsOn ?? []) {
      if (!acts.has(d)) add('erro', 'referencia-inexistente', `${a.id}: dependsOn desconhecido: ${d}.`);
      else if (DONE.includes(a.status) && !DONE.includes(acts.get(d).status)) add('aviso', 'roadmap-inconsistente', `${a.id} concluída antes da dependência ${d} (${acts.get(d).status}).`);
    }
    if (a.origin === 'agente' && !['proposta', 'descartada'].includes(a.status) && !a.approvedBy) add('erro', 'aprovacao-ausente', `${a.id}: proposta de agente promovida a "${a.status}" sem aprovação do usuário (approvedBy).`);
    if (checkPaths) for (const e of a.evidence ?? []) if (!exists(reg.root, e)) add('erro', 'evidencia-inexistente', `${a.id}: evidência inexistente: ${e}.`);
    if (a.requirementReport) {
      const rows = reportRows(join(reg.root, a.requirementReport));
      if (!rows) add('erro', 'requisito-omitido', `${a.id}: matriz de requisitos ausente: ${a.requirementReport}.`);
      else {
        const cov = coverage(a.requirements ?? [], rows.map((r) => r[0]));
        for (const id of cov.missing) add('erro', 'requisito-omitido', `${a.id}: requisito omitido na matriz: ${id}.`, a.requirementReport);
        for (const id of cov.duplicate) add('erro', 'requisito-repetido', `${a.id}: requisito repetido na matriz: ${id}.`, a.requirementReport);
        for (const id of cov.unexpected) add('erro', 'requisito-nao-registrado', `${a.id}: requisito fora do registro: ${id}.`, a.requirementReport);
      }
    }
  }
  for (const v of reg.versions) {
    if (v.status !== 'publicada') continue;
    for (const a of reg.roadmap.activities.filter((x) => x.version === v.id && ['proposta', 'planejada', 'aprovada', 'em-andamento'].includes(x.status))) {
      out.push(issue('aviso', 'roadmap-inconsistente', `Versão ${v.id} publicada com atividade ${a.id} em "${a.status}".`, R));
    }
  }
  const seenV = new Set();
  for (const v of reg.versions) {
    if (!v.id || seenV.has(v.id)) out.push(issue('erro', 'id-duplicado', `Versão sem id ou repetida: "${v.id}".`, 'versions.json'));
    seenV.add(v.id);
    if (!VERSION.includes(v.status)) out.push(issue('erro', 'estado-invalido', `Versão ${v.id}: status inválido: "${v.status}".`, 'versions.json'));
    if (checkPaths) for (const d of v.docs ?? []) if (!exists(reg.root, d)) out.push(issue('erro', 'caminho-invalido', `Versão ${v.id}: documento inexistente: ${d}.`, 'versions.json'));
  }
  for (const e of reg.events) {
    if (!String(e.date ?? '').trim() || !String(e.title ?? '').trim()) out.push(issue('erro', 'campo-ausente', 'Evento sem data ou título.', 'events.json'));
    if (!EVENT_KINDS.includes(e.type)) out.push(issue('erro', 'estado-invalido', `Evento "${e.title}": tipo inválido: "${e.type}".`, 'events.json'));
    for (const c of e.components ?? []) if (!ids.has(c)) out.push(issue('erro', 'referencia-inexistente', `Evento "${e.title}": componente desconhecido: ${c}.`, 'events.json'));
  }
  return out;
}

function dependencyCycle(comps) {
  const g = new Map(comps.map((c) => [c.id, c.dependsOn ?? []]));
  const state = new Map();
  const stack = [];
  const dfs = (n) => {
    state.set(n, 1);
    stack.push(n);
    for (const m of g.get(n) ?? []) {
      const s = state.get(m) ?? 0;
      if (s === 0 && g.has(m)) { const c = dfs(m); if (c) return c; }
      else if (s === 1) return [...stack.slice(stack.indexOf(m)), m];
    }
    stack.pop();
    state.set(n, 2);
    return null;
  };
  for (const k of [...g.keys()].sort()) if (!(state.get(k) ?? 0)) { const c = dfs(k); if (c) return c; }
  return null;
}

// ------------------------------------------------------------------------------------------------
// procedimentos (escrita atômica com verificação de concorrência)
// ------------------------------------------------------------------------------------------------
// Auditoria de omissões (mesma regra de src-tauri/src/arch/audit.rs)

const norm = (p) => String(p).replace(/\\/g, '/').replace(/^\.\//, '').replace(/\/+$/, '');
const under = (f, p) => { const q = norm(p); return !!q && (f === q || f.startsWith(`${q}/`)); };

/** Componente cujo caminho mais específico cobre o arquivo. */
export function ownerOf(reg, rel) {
  const f = norm(rel);
  let best = null;
  for (const c of reg.components) for (const p of c.paths ?? []) if (under(f, p) && (!best || norm(p).length > best[0])) best = [norm(p).length, c.id];
  return best?.[1] ?? null;
}

function gitOut(root, args) {
  try { return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 << 20 }); } catch { return null; }
}

/** Alterações desde `since` (commit) mais as não commitadas → achados e veredito ok | atencao | omissao. */
export function auditChanges(root, since) {
  const reg = loadRegistry(root);
  const codes = new Map();
  const put = (code, path) => { const p = norm(path); const cur = codes.get(p); if (!(cur === 'A' || cur === '?')) codes.set(p, code); };
  if (since) for (const l of (gitOut(root, ['diff', '--name-status', since]) ?? '').split('\n')) {
    const parts = l.split('\t'); if (parts.length >= 2) put(parts[0][0], parts[parts.length - 1]);
  }
  for (const l of (gitOut(root, ['status', '--porcelain=v1', '--untracked-files=all']) ?? '').split('\n')) {
    if (l.length < 4) continue;
    const xy = l.slice(0, 2); let p = l.slice(3); if (p.includes(' -> ')) p = p.split(' -> ')[1];
    put(xy === '??' ? '?' : xy.includes('A') ? 'A' : xy.includes('D') ? 'D' : xy.includes('R') ? 'R' : 'M', p.replace(/^"|"$/g, ''));
  }
  const excluded = (p) => under(p, reg.dir) || under(p, reg.decisionsDir) || reg.coverage.some((x) => under(p, x));
  const changed = [...codes].map(([path, code]) => ({ path, code, component: ownerOf(reg, path), excluded: excluded(path) }));
  const registryTouched = changed.some((c) => under(c.path, reg.dir));
  let before = [];
  if (since) { const t = gitOut(root, ['show', `${since}:${reg.dir}/components.json`]); if (t) try { before = JSON.parse(t.replace(/^\uFEFF/, '')).components ?? []; } catch { /* registro antigo inválido */ } }
  const bIds = new Set(before.map((c) => c.id)); const nIds = new Set(reg.components.map((c) => c.id));
  const addedIds = [...nIds].filter((i) => !bIds.has(i)).sort();
  const removedIds = before.length ? [...bIds].filter((i) => !nIds.has(i)).sort() : [];
  const groups = new Map();
  for (const c of changed.filter((c) => (c.code === 'A' || c.code === '?') && !c.component && !c.excluded)) {
    const parts = c.path.split('/'); const g = parts.length <= 1 ? '(raiz)' : parts.length === 2 ? parts[0] : `${parts[0]}/${parts[1]}`;
    groups.set(g, (groups.get(g) ?? 0) + 1);
  }
  const total = [...groups.values()].reduce((a, b) => a + b, 0);
  const dirs = [...groups].map(([d, n]) => `${d} (${n})`).join(', ');
  const findings = [];
  if (total) findings.push(registryTouched
    ? issue('aviso', 'cobertura-incompleta', `${total} arquivo(s) novo(s) ainda fora de qualquer componente registrado: ${dirs}.`)
    : issue('erro', 'registro-omitido', `${total} arquivo(s) novo(s) fora de qualquer componente e o registro arquitetural não foi atualizado: ${dirs}.`));
  for (const id of removedIds) findings.push(issue('erro', 'componente-removido', `${id} foi removido do registro; IDs são permanentes — marque implementation "descontinuado".`, null, id));
  for (const id of addedIds) findings.push(issue('info', 'componente-registrado', `Componente registrado nesta atividade: ${id}.`, null, id));
  const verdict = findings.some((x) => x.severity === 'erro') ? 'omissao' : findings.some((x) => x.severity === 'aviso') ? 'atencao' : 'ok';
  return { baseline: since ? `desde ${since}` : 'alterações não commitadas', changed, registryTouched, addedIds, removedIds, uncoveredDirs: [...groups], findings, verdict };
}

// ------------------------------------------------------------------------------------------------

const sha = (s) => createHash('sha256').update(s ?? '').digest('hex');

function edit(file, initial, fn) {
  const before = existsSync(file) ? readFileSync(file, 'utf8') : null;
  const data = before === null ? structuredClone(initial) : JSON.parse(before.replace(/^﻿/, ''));
  const result = fn(data);
  const now = existsSync(file) ? readFileSync(file, 'utf8') : null;
  if (sha(now) !== sha(before)) throw new Error(`${file} foi alterado por outro processo durante a operação; nada foi gravado. Repita sobre o estado atual.`);
  if (data.updated !== undefined || before === null) data.updated = new Date().toISOString().slice(0, 10);
  const tmp = `${file}.${process.pid}.tmp`;
  writeFileSync(tmp, `${JSON.stringify(data, null, 2)}\n`);
  renameSync(tmp, file);
  return result;
}

const list = (v) => (v ? String(v).split(',').map((s) => s.trim()).filter(Boolean) : []);

function parseArgs(argv) {
  const a = { _: [], set: [] };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (!k.startsWith('--')) { a._.push(k); continue; }
    const key = k.slice(2);
    const val = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true;
    if (key === 'set') a.set.push(val); else a[key] = val;
  }
  return a;
}

function need(a, ...keys) { for (const k of keys) if (!a[k] || a[k] === true) throw new Error(`Informe --${k}.`); }

function guarded(root, op) {
  // valida o estado resultante: operações que introduzem erro de referência/ciclo são revertidas
  const before = validateRegistry(loadRegistry(root), { checkPaths: false }).filter((i) => i.severity === 'erro').map((i) => i.message);
  const { dir } = locate(root);
  const files = ['components.json', 'roadmap.json', 'events.json'].map((f) => join(root, dir, f));
  const snapshot = files.map((f) => (existsSync(f) ? readFileSync(f, 'utf8') : null));
  const r = op();
  const after = validateRegistry(loadRegistry(root), { checkPaths: false }).filter((i) => i.severity === 'erro' && !before.includes(i.message));
  if (after.length) {
    files.forEach((f, i) => { if (snapshot[i] !== null) writeFileSync(f, snapshot[i]); else if (existsSync(f)) rmSync(f); });
    throw new Error(`Operação revertida; ela introduziria erro(s):\n- ${after.map((i) => i.message).join('\n- ')}`);
  }
  return r;
}

export function run(argv, cwd = process.cwd()) {
  const a = parseArgs(argv);
  const cmd = a._[0];
  const root = resolve(a.root ?? cwd);
  const { dir } = locate(root);
  const compsFile = join(root, dir, 'components.json');
  const roadFile = join(root, dir, 'roadmap.json');
  const eventsFile = join(root, dir, 'events.json');
  const compInit = { schema: 'agentium.registry.components/2', components: [] };
  const findComp = (data, id) => { const c = data.components.find((x) => x.id === id); if (!c) throw new Error(`Componente não encontrado: ${id}`); return c; };
  const stamp = (c) => { c.updated = new Date().toISOString().slice(0, 10); };
  switch (cmd) {
    case 'validate': {
      const reg = loadRegistry(root);
      if (!reg.present) throw new Error(`Registro não encontrado em ${dir}/components.json.`);
      const issues = validateRegistry(reg, { checkPaths: !a['no-paths'] });
      const errors = issues.filter((i) => i.severity === 'erro');
      if (a.json) console.log(JSON.stringify({ ok: !errors.length, issues }, null, 2));
      else {
        for (const i of issues) console.log(`${i.severity.toUpperCase().padEnd(5)} [${i.code}] ${i.message}`);
        console.log(`Registro: ${reg.components.length} componente(s), ${reg.roadmap.activities.length} atividade(s) · ${errors.length} erro(s), ${issues.length - errors.length} aviso(s)/info.`);
      }
      return errors.length ? 1 : 0;
    }
    case 'add-component': {
      need(a, 'id', 'name', 'responsibility');
      guarded(root, () => edit(compsFile, compInit, (d) => {
        d.components ??= [];
        if (d.components.some((c) => c.id === a.id)) throw new Error(`Já existe o componente ${a.id} (ids são permanentes; use update-component).`);
        const c = { id: a.id, name: a.name };
        if (a.kind) c.kind = a.kind;
        if (a.parent) c.parent = a.parent;
        c.responsibility = a.responsibility;
        if (a.summary) c.summary = a.summary;
        if (a.version) c.version = a.version;
        c.paths = list(a.paths);
        c.dependsOn = list(a['depends-on']);
        c.implementation = a.implementation ?? 'implementado';
        c.homologation = { state: a.homologation ?? 'pendente', evidence: list(a.evidence) };
        if (a.since) c.since = a.since;
        c.provenance = a.inferred ? { source: 'inferido', basis: String(a.inferred), at: new Date().toISOString() } : { source: 'declarado', by: a.by ?? 'agente', at: new Date().toISOString() };
        stamp(c);
        d.components.push(c);
      }));
      console.log(`Componente ${a.id} registrado.`);
      return 0;
    }
    case 'update-component': {
      need(a, 'id');
      if (!a.set.length) throw new Error('Informe ao menos um --set campo=valor.');
      guarded(root, () => edit(compsFile, compInit, (d) => {
        const c = findComp(d, a.id);
        for (const kv of a.set) {
          const i = String(kv).indexOf('=');
          if (i < 1) throw new Error(`--set inválido: ${kv}`);
          const k = kv.slice(0, i);
          const v = kv.slice(i + 1);
          if (k === 'id') throw new Error('O id é permanente.');
          c[k] = ['paths', 'dependsOn', 'docs', 'decisions', 'activities', 'responsibilities', 'skills', 'externalDependencies'].includes(k) ? list(v) : v === '' ? undefined : v;
        }
        stamp(c);
      }));
      console.log(`Componente ${a.id} atualizado.`);
      return 0;
    }
    case 'add-dependency': {
      need(a, 'id', 'on');
      guarded(root, () => edit(compsFile, compInit, (d) => {
        const c = findComp(d, a.id);
        c.dependsOn ??= [];
        if (!c.dependsOn.includes(a.on)) c.dependsOn.push(a.on);
        stamp(c);
      }));
      console.log(`${a.id} → ${a.on} registrado.`);
      return 0;
    }
    case 'set-state': {
      need(a, 'id');
      guarded(root, () => edit(compsFile, compInit, (d) => {
        const c = findComp(d, a.id);
        if (a.implementation) c.implementation = a.implementation;
        c.homologation ??= { state: 'pendente', evidence: [] };
        if (a.homologation) c.homologation.state = a.homologation;
        for (const e of list(a.evidence)) if (!c.homologation.evidence.includes(e)) c.homologation.evidence.push(e);
        if (a.note) c.homologation.note = a.note;
        stamp(c);
      }));
      console.log(`Estado de ${a.id} atualizado.`);
      return 0;
    }
    case 'deprecate': {
      need(a, 'id', 'reason');
      guarded(root, () => edit(compsFile, compInit, (d) => {
        const c = findComp(d, a.id);
        c.implementation = 'descontinuado';
        c.homologation ??= { state: 'nao-aplicavel', evidence: [] };
        c.homologation.note = String(a.reason);
        stamp(c);
      }));
      console.log(`${a.id} marcado como descontinuado (id preservado).`);
      return 0;
    }
    case 'link-activity': {
      need(a, 'activity', 'component');
      guarded(root, () => edit(roadFile, { schema: 'agentium.registry.roadmap/2', activities: [] }, (d) => {
        const act = (d.activities ?? []).find((x) => x.id === a.activity);
        if (!act) throw new Error(`Atividade não encontrada: ${a.activity}`);
        act.components ??= [];
        if (!act.components.includes(a.component)) act.components.push(a.component);
      }));
      console.log(`${a.activity} vinculada a ${a.component}.`);
      return 0;
    }
    case 'add-event': {
      need(a, 'type', 'title');
      if (!EVENT_KINDS.includes(a.type)) throw new Error(`Tipo inválido; use: ${EVENT_KINDS.join(', ')}`);
      guarded(root, () => edit(eventsFile, { schema: 'agentium.registry.events/1', events: [] }, (d) => {
        d.events ??= [];
        const e = { date: a.date ?? new Date().toISOString(), type: a.type, title: a.title, components: list(a.components) };
        if (a.version) e.version = a.version;
        if (a.agent) e.agent = a.agent;
        if (a.evidence) e.evidence = list(a.evidence);
        if (a.commit) e.commit = a.commit;
        d.events.push(e);
      }));
      console.log('Evento registrado.');
      return 0;
    }
    case 'audit': {
      const r = auditChanges(root, a.since && a.since !== true ? String(a.since) : null);
      if (a.json) console.log(JSON.stringify(r, null, 2));
      else {
        for (const i of r.findings) console.log(`${i.severity.toUpperCase().padEnd(5)} [${i.code}] ${i.message}`);
        console.log(`Auditoria (${r.baseline}): ${r.changed.length} arquivo(s) alterado(s), registro ${r.registryTouched ? 'atualizado' : 'inalterado'} · veredito: ${r.verdict}.`);
      }
      return r.verdict === 'omissao' ? 1 : 0;
    }
    default:
      console.log('Comandos: validate, audit, add-component, update-component, add-dependency, set-state, deprecate, link-activity, add-event (veja o cabeçalho do script).');
      return cmd ? 2 : 0;
  }
}

const isMain = process.argv[1] && resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase();
if (isMain) {
  try { process.exitCode = run(process.argv.slice(2)); }
  catch (e) { console.error(`Erro: ${e.message}`); process.exitCode = 1; }
}
export const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
