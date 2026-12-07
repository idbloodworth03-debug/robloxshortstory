// Small shared helpers for the Node side of the engine (no dependencies beyond `yaml`).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const rel = (p: string) => path.relative(ROOT, p) || '.';
export const abs = (p: string) => (path.isAbsolute(p) ? p : path.join(ROOT, p));

export function ensureDir(d: string): string { fs.mkdirSync(d, { recursive: true }); return d; }
export function exists(p: string): boolean { return fs.existsSync(p); }

export function readYaml(p: string): any {
  const doc = YAML.parseDocument(fs.readFileSync(p, 'utf8'), { prettyErrors: true });
  if (doc.errors.length) throw new Error(`${rel(p)}: ${doc.errors.map((e) => e.message).join('\n')}`);
  return doc.toJS() ?? {};
}
export function readJson(p: string): any { return JSON.parse(fs.readFileSync(p, 'utf8')); }
export function writeJson(p: string, v: unknown): void {
  ensureDir(path.dirname(p));
  fs.writeFileSync(p, JSON.stringify(v, null, 2) + '\n');
}
export function writeText(p: string, s: string): void { ensureDir(path.dirname(p)); fs.writeFileSync(p, s); }

export function isPlainObject(v: unknown): v is Record<string, any> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** Deep merge: objects merge key by key, everything else (arrays included) is replaced by the later layer. */
export function deepMerge<T>(...layers: any[]): T {
  const out: any = {};
  for (const layer of layers) {
    if (!isPlainObject(layer)) continue;
    for (const [k, v] of Object.entries(layer)) {
      if (v === undefined) continue;
      out[k] = isPlainObject(v) && isPlainObject(out[k]) ? deepMerge(out[k], v) : clone(v);
    }
  }
  return out as T;
}
export function clone<T>(v: T): T { return v === undefined ? v : JSON.parse(JSON.stringify(v)); }

/** JSON with sorted keys, so equal content always hashes the same. */
export function stableStringify(v: unknown): string {
  if (Array.isArray(v)) return '[' + v.map(stableStringify).join(',') + ']';
  if (isPlainObject(v)) return '{' + Object.keys(v).sort().map((k) => JSON.stringify(k) + ':' + stableStringify(v[k])).join(',') + '}';
  return JSON.stringify(v ?? null);
}
export function sha(...parts: unknown[]): string {
  const h = crypto.createHash('sha256');
  for (const p of parts) h.update(typeof p === 'string' ? p : stableStringify(p)), h.update('\0');
  return h.digest('hex').slice(0, 20);
}

/** Hash every file under the given dirs (sorted), for "engine code changed" cache keys. */
export function hashTree(dirs: string[], exts = ['.js', '.ts', '.py', '.html', '.json']): string {
  const files: string[] = [];
  const walk = (d: string) => {
    if (!fs.existsSync(d)) return;
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.name.startsWith('.') || e.name === '__pycache__' || e.name === 'node_modules') continue;
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p); else if (exts.includes(path.extname(e.name))) files.push(p);
    }
  };
  dirs.forEach((d) => walk(abs(d)));
  files.sort();
  const h = crypto.createHash('sha256');
  for (const f of files) h.update(rel(f)), h.update(fs.readFileSync(f));
  return h.digest('hex').slice(0, 20);
}

export const fmtS = (s: number) => `${s.toFixed(2)} s`;
export const pad = (n: number, w = 4) => String(n).padStart(w, '0');
