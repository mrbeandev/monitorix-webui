import { spawn } from 'node:child_process';
import { access } from 'node:fs/promises';
import { constants } from 'node:fs';
import type { RrdInfo } from './types.js';

const MAX_CONCURRENT = 4;
let active = 0;
const waiting: Array<() => void> = [];

async function acquire(): Promise<() => void> {
  if (active >= MAX_CONCURRENT) {
    await new Promise<void>((resolve) => waiting.push(resolve));
  }
  active++;
  return () => {
    active--;
    const next = waiting.shift();
    if (next) next();
  };
}

interface RunResult {
  stdout: string;
  stderr: string;
  code: number;
}

async function run(bin: string, args: string[]): Promise<RunResult> {
  const release = await acquire();
  try {
    return await new Promise<RunResult>((resolve, reject) => {
      const child = spawn(bin, args, { stdio: ['ignore', 'pipe', 'pipe'] });
      let stdout = '';
      let stderr = '';
      child.stdout.on('data', (d: Buffer) => (stdout += d.toString('utf8')));
      child.stderr.on('data', (d: Buffer) => (stderr += d.toString('utf8')));
      child.once('error', reject);
      child.once('close', (code) => resolve({ stdout, stderr, code: code ?? -1 }));
    });
  } finally {
    release();
  }
}

export async function rrdtoolVersion(bin: string): Promise<string | null> {
  try {
    const { stdout } = await run(bin, ['--version']);
    const match = /RRDtool\s+([0-9.]+)/i.exec(stdout);
    return match ? match[1]! : stdout.split('\n')[0] ?? null;
  } catch {
    return null;
  }
}

export async function rrdInfo(bin: string, file: string): Promise<RrdInfo> {
  await access(file, constants.R_OK);
  const { stdout, stderr, code } = await run(bin, ['info', file]);
  if (code !== 0) throw new Error(`rrdtool info failed: ${stderr.trim()}`);

  const ds: RrdInfo['ds'] = {};
  let step = 0;
  let lastUpdate = 0;
  let rraCount = 0;

  for (const line of stdout.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const m = /^([a-zA-Z0-9_\[\].]+)\s*=\s*(.*)$/.exec(trimmed);
    if (!m) continue;
    const key = m[1]!;
    const valRaw = (m[2] ?? '').trim();
    const val = valRaw.replace(/^"|"$/g, '');

    if (key === 'step') step = Number(val);
    else if (key === 'last_update') lastUpdate = Number(val);
    else if (/^rra\[\d+\]\.cf$/.test(key)) rraCount++;
    else {
      const dsMatch = /^ds\[([^\]]+)\]\.(type|min|max)$/.exec(key);
      if (dsMatch) {
        const [, name, prop] = dsMatch;
        const entry = (ds[name!] ??= { type: 'GAUGE' });
        if (prop === 'type') entry.type = val;
        else if (prop === 'min') entry.min = val === 'NaN' ? undefined : Number(val);
        else if (prop === 'max') entry.max = val === 'NaN' ? undefined : Number(val);
      }
    }
  }

  return { filename: file, step, lastUpdate, ds, rraCount };
}

export interface XportArgs {
  file: string;
  ds: string[];
  from: string | number;
  to: string | number;
  step?: number;
  cf?: 'AVERAGE' | 'MAX' | 'MIN' | 'LAST';
}

export interface XportResult {
  step: number;
  start: number;
  end: number;
  legend: string[];
  rows: Array<[number, ...(number | null)[]]>;
}

export async function rrdXport(bin: string, args: XportArgs): Promise<XportResult> {
  const cf = args.cf ?? 'AVERAGE';
  const cli: string[] = ['xport', '--json', '--start', String(args.from), '--end', String(args.to)];
  if (args.step) cli.push('--step', String(args.step));

  args.ds.forEach((dsName, idx) => {
    const vname = `v${idx}`;
    cli.push(`DEF:${vname}=${args.file}:${dsName}:${cf}`);
    cli.push(`XPORT:${vname}:${dsName}`);
  });

  const { stdout, stderr, code } = await run(bin, cli);
  if (code !== 0) throw new Error(`rrdtool xport failed: ${stderr.trim() || stdout.trim()}`);

  // rrdtool's --json output has trailing commas and JS-style comments — normalise.
  const cleaned = stdout
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/,(\s*[}\]])/g, '$1');

  const parsed = JSON.parse(cleaned) as {
    meta: { start: number; end: number; step: number; legend: string[] };
    data: Array<Array<number | null>>;
  };

  const stepOut = parsed.meta.step;
  const start = parsed.meta.start;
  const rows: XportResult['rows'] = parsed.data.map((row, i) => {
    const ts = start + i * stepOut;
    const values = row.map((v) => (v === null || Number.isNaN(v) ? null : v));
    return [ts, ...values] as [number, ...(number | null)[]];
  });

  return {
    step: stepOut,
    start: parsed.meta.start,
    end: parsed.meta.end,
    legend: parsed.meta.legend,
    rows,
  };
}
