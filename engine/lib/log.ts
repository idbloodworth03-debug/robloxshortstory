// Stage logging: a short PASS/FAIL summary on the terminal, full logs in out/logs/<project>/<video>/<stage>.log.
import fs from 'node:fs';
import path from 'node:path';
import { ensureDir, ROOT, rel } from './util.ts';

export type Result = { ok: boolean; label: string; detail?: string };

export class StageLog {
  stage: string;
  file: string;
  results: Result[] = [];
  t0 = Date.now();
  private fd: number;

  constructor(project: string, video: string, stage: string) {
    this.stage = stage;
    this.file = path.join(ensureDir(path.join(ROOT, 'out', 'logs', project, video)), `${stage}.log`);
    this.fd = fs.openSync(this.file, 'w');
    this.write(`# ${project}/${video} ${stage} ${new Date().toISOString()}`);
  }
  /** Full detail: goes to the log file only. */
  write(...lines: unknown[]) {
    for (const l of lines) fs.writeSync(this.fd, (typeof l === 'string' ? l : JSON.stringify(l, null, 2)) + '\n');
  }
  /** A one-line progress note on the terminal (and in the log). */
  note(msg: string) { this.write(msg); process.stdout.write(`  ${msg}\n`); }
  pass(label: string, detail = '') { this.results.push({ ok: true, label, detail }); this.write(`PASS ${label} ${detail}`); }
  fail(label: string, detail = '') { this.results.push({ ok: false, label, detail }); this.write(`FAIL ${label} ${detail}`); }
  check(ok: boolean, label: string, detail = '') { ok ? this.pass(label, detail) : this.fail(label, detail); return ok; }
  get ok() { return this.results.every((r) => r.ok); }

  /** Print the short summary: one line per result, failures first. Returns the exit code. */
  summary(extra: string[] = []): number {
    const secs = ((Date.now() - this.t0) / 1000).toFixed(1);
    const fails = this.results.filter((r) => !r.ok);
    const head = `${this.ok ? 'PASS' : 'FAIL'} ${this.stage} (${secs} s, ${this.results.length - fails.length}/${this.results.length} ok)`;
    const lines = [head, ...fails.map((r) => `  FAIL ${r.label}${r.detail ? ': ' + r.detail : ''}`),
      ...this.results.filter((r) => r.ok).slice(0, 12).map((r) => `  ok   ${r.label}${r.detail ? ': ' + r.detail : ''}`),
      ...(this.results.filter((r) => r.ok).length > 12 ? [`  ... ${this.results.filter((r) => r.ok).length - 12} more ok`] : []),
      ...extra.map((e) => `  ${e}`), `  log: ${rel(this.file)}`];
    this.write(...lines);
    console.log(lines.join('\n'));
    fs.closeSync(this.fd);
    return this.ok ? 0 : 1;
  }
}
