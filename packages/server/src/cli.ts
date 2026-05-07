#!/usr/bin/env node
import { serve } from '@hono/node-server';
import { access } from 'node:fs/promises';
import { constants } from 'node:fs';
import type { Config } from './types.js';
import { createApp } from './server.js';

const HELP = `monitorix-webui — interactive web UI for Monitorix

Usage:
  monitorix-webui [options]

Options:
  --rrd-path <dir>     RRD files directory      [env MONITORIX_RRD_PATH]    (default: read from monitorix.conf base_lib)
  --conf <file>        monitorix.conf path      [env MONITORIX_CONF]        (default /etc/monitorix/monitorix.conf)
  --port <n>           HTTP port                [env PORT]                  (default 8088)
  --host <addr>        Bind address             [env HOST]                  (default 0.0.0.0)
  --base-path <p>      Mount under sub-path     [env BASE_PATH]             (default /)
  --auth <user:pass>   HTTP basic auth          [env BASIC_AUTH]
  --refresh <sec>      Default refresh seconds                              (default 60)
  --rrdtool <bin>      Path to rrdtool          [env RRDTOOL_BIN]           (default rrdtool)
  -h, --help           Show this help
  -v, --version        Show version
`;

function parseArgs(argv: string[]): Partial<Config> & { help?: boolean; version?: boolean } {
  const out: Partial<Config> & { help?: boolean; version?: boolean } = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    const next = (): string => {
      const v = argv[++i];
      if (v === undefined) throw new Error(`missing value for ${a}`);
      return v;
    };
    switch (a) {
      case '-h':
      case '--help': out.help = true; break;
      case '-v':
      case '--version': out.version = true; break;
      case '--rrd-path': out.rrdPath = next(); break;
      case '--conf': out.confPath = next(); break;
      case '--port': out.port = Number(next()); break;
      case '--host': out.host = next(); break;
      case '--base-path': out.basePath = next(); break;
      case '--auth': out.basicAuth = next(); break;
      case '--refresh': out.refreshSec = Number(next()); break;
      case '--rrdtool': out.rrdtoolBin = next(); break;
      default:
        if (a.startsWith('-')) throw new Error(`unknown flag: ${a}`);
    }
  }
  return out;
}

function fromEnv(): Partial<Config> {
  return {
    rrdPath: process.env.MONITORIX_RRD_PATH,
    confPath: process.env.MONITORIX_CONF,
    port: process.env.PORT ? Number(process.env.PORT) : undefined,
    host: process.env.HOST,
    basePath: process.env.BASE_PATH,
    basicAuth: process.env.BASIC_AUTH ?? null,
    rrdtoolBin: process.env.RRDTOOL_BIN,
  };
}

function buildConfig(args: Partial<Config>, env: Partial<Config>): Config {
  const cfg: Config = {
    rrdPath: args.rrdPath ?? env.rrdPath,
    confPath: args.confPath ?? env.confPath ?? '/etc/monitorix/monitorix.conf',
    port: args.port ?? env.port ?? 8088,
    host: args.host ?? env.host ?? '0.0.0.0',
    basePath: args.basePath ?? env.basePath ?? '/',
    basicAuth: args.basicAuth ?? env.basicAuth ?? null,
    refreshSec: args.refreshSec ?? 60,
    rrdtoolBin: args.rrdtoolBin ?? env.rrdtoolBin ?? 'rrdtool',
  };
  if (!cfg.basePath.startsWith('/')) cfg.basePath = '/' + cfg.basePath;
  cfg.basePath = cfg.basePath.replace(/\/+$/, '') || '/';
  return cfg;
}

async function preflight(cfg: Config): Promise<void> {
  try {
    await access(cfg.confPath, constants.R_OK);
  } catch {
    throw new Error(`cannot read monitorix.conf at ${cfg.confPath} — set with --conf or MONITORIX_CONF`);
  }
  if (cfg.rrdPath) {
    try {
      await access(cfg.rrdPath, constants.R_OK | constants.X_OK);
    } catch {
      throw new Error(`cannot read RRD dir at ${cfg.rrdPath} — set with --rrd-path or MONITORIX_RRD_PATH`);
    }
  }
}

async function main() {
  let parsed;
  try {
    parsed = parseArgs(process.argv.slice(2));
  } catch (e) {
    process.stderr.write(`${(e as Error).message}\n\n${HELP}`);
    process.exit(2);
  }
  if (parsed.help) {
    process.stdout.write(HELP);
    return;
  }
  if (parsed.version) {
    const pkg = await import('../package.json', { with: { type: 'json' } }).catch(() => ({ default: { version: '0.0.0' } }));
    process.stdout.write(`${(pkg as any).default?.version ?? 'dev'}\n`);
    return;
  }

  const cfg = buildConfig(parsed, fromEnv());
  try {
    await preflight(cfg);
  } catch (e) {
    process.stderr.write(`error: ${(e as Error).message}\n`);
    process.exit(1);
  }

  const app = await createApp(cfg);
  const server = serve({ fetch: app.fetch, port: cfg.port, hostname: cfg.host });

  const url = `http://${cfg.host}:${cfg.port}${cfg.basePath === '/' ? '' : cfg.basePath}`;
  process.stdout.write(`\n  monitorix-webui\n`);
  process.stdout.write(`  ━━━━━━━━━━━━━━━\n`);
  process.stdout.write(`  ▸ url      ${url}\n`);
  process.stdout.write(`  ▸ rrd      ${cfg.rrdPath ?? '(from conf base_lib)'}\n`);
  process.stdout.write(`  ▸ conf     ${cfg.confPath}\n`);
  process.stdout.write(`  ▸ auth     ${cfg.basicAuth ? 'basic (configured)' : 'none'}\n`);
  process.stdout.write(`  ▸ refresh  ${cfg.refreshSec}s\n\n`);

  const shutdown = () => {
    process.stdout.write('\nshutting down...\n');
    server.close(() => process.exit(0));
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

main().catch((e) => {
  process.stderr.write(`fatal: ${(e as Error).stack ?? (e as Error).message}\n`);
  process.exit(1);
});
