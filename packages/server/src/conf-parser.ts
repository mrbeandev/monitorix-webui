import { readFile, readdir } from 'node:fs/promises';
import { resolve, dirname, join } from 'node:path';
import type { ConfBlock } from './types.js';

const SECTION_OPEN = /^<([a-zA-Z0-9_]+)>\s*$/;
const SECTION_CLOSE = /^<\/([a-zA-Z0-9_]+)>\s*$/;
const KV = /^([a-zA-Z0-9_]+)\s*=\s*(.*?)\s*$/;

export async function parseMonitorixConf(confPath: string): Promise<ConfBlock> {
  const root = await parseFile(confPath);
  const includeDir = typeof root.include_dir === 'string' ? root.include_dir : null;
  if (includeDir) {
    const dir = resolve(dirname(confPath), includeDir);
    let entries: string[] = [];
    try {
      entries = await readdir(dir);
    } catch {
      // directory missing — that's fine
    }
    for (const name of entries.sort()) {
      if (!name.endsWith('.conf')) continue;
      try {
        const overlay = await parseFile(join(dir, name));
        deepMerge(root, overlay);
      } catch (e) {
        process.stderr.write(`[conf] failed to parse ${name}: ${(e as Error).message}\n`);
      }
    }
  }
  return root;
}

async function parseFile(path: string): Promise<ConfBlock> {
  const text = await readFile(path, 'utf8');
  return parseText(text);
}

export function parseText(text: string): ConfBlock {
  const lines = text.split(/\r?\n/);
  const root: ConfBlock = {};
  const stack: ConfBlock[] = [root];
  const nameStack: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i] ?? '';
    const line = raw.replace(/^\s+|\s+$/g, '');
    if (!line || line.startsWith('#')) continue;

    const close = SECTION_CLOSE.exec(line);
    if (close) {
      const name = close[1]!;
      const expected = nameStack[nameStack.length - 1];
      if (expected !== name) {
        throw new Error(`line ${i + 1}: expected </${expected ?? 'eof'}> but got </${name}>`);
      }
      stack.pop();
      nameStack.pop();
      continue;
    }

    const open = SECTION_OPEN.exec(line);
    if (open) {
      const name = open[1]!;
      const parent = stack[stack.length - 1]!;
      const existing = parent[name];
      const block: ConfBlock = isBlock(existing) ? existing : {};
      parent[name] = block;
      stack.push(block);
      nameStack.push(name);
      continue;
    }

    const kv = KV.exec(line);
    if (kv) {
      const [, key, val] = kv;
      const parent = stack[stack.length - 1]!;
      parent[key!] = stripQuotes(val ?? '');
      continue;
    }
    // unknown line — ignore (Monitorix's parser is permissive)
  }

  if (nameStack.length > 0) {
    throw new Error(`unterminated section: <${nameStack[nameStack.length - 1]}>`);
  }
  return root;
}

function isBlock(v: unknown): v is ConfBlock {
  return typeof v === 'object' && v !== null;
}

function stripQuotes(s: string): string {
  if (s.length >= 2) {
    const first = s[0];
    const last = s[s.length - 1];
    if ((first === '"' && last === '"') || (first === "'" && last === "'")) {
      return s.slice(1, -1);
    }
  }
  return s;
}

function deepMerge(target: ConfBlock, source: ConfBlock): void {
  for (const key of Object.keys(source)) {
    const sv = source[key];
    const tv = target[key];
    if (isBlock(sv) && isBlock(tv)) {
      deepMerge(tv, sv);
    } else {
      target[key] = sv as string | ConfBlock;
    }
  }
}

// Helpers for downstream consumers ---------------------------------------------------

export function getString(block: ConfBlock | undefined, key: string): string | undefined {
  if (!block) return undefined;
  const v = block[key];
  return typeof v === 'string' ? v : undefined;
}

export function getBlock(block: ConfBlock | undefined, key: string): ConfBlock | undefined {
  if (!block) return undefined;
  const v = block[key];
  return isBlock(v) ? v : undefined;
}

export function getEnabledModules(root: ConfBlock): Map<string, boolean> {
  const map = new Map<string, boolean>();
  const enable = getBlock(root, 'graph_enable');
  if (!enable) return map;
  for (const [k, v] of Object.entries(enable)) {
    if (typeof v === 'string') {
      map.set(k, v.trim().toLowerCase() === 'y');
    }
  }
  return map;
}

export function getGraphTitles(root: ConfBlock): Map<string, string> {
  const map = new Map<string, string>();
  const titles = getBlock(root, 'graph_title');
  if (!titles) return map;
  for (const [k, v] of Object.entries(titles)) {
    if (typeof v === 'string') map.set(k, v);
  }
  return map;
}
