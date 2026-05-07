import type { ModuleMeta } from '../types.js';

const meta: ModuleMeta = {
  charts: [
    {
      id: 'load',
      title: 'Load average',
      ds: ['system_load1', 'system_load5', 'system_load15'],
      colors: ['#3b82f6', '#a855f7', '#ec4899'],
    },
    {
      id: 'memory',
      title: 'Memory',
      ds: ['system_macti', 'system_minac', 'system_mbuff', 'system_mcach', 'system_mfree'],
      unit: 'kB',
      stack: true,
      colors: ['#ef4444', '#f97316', '#eab308', '#84cc16', '#22c55e'],
    },
    {
      id: 'processes',
      title: 'Processes by state',
      ds: ['system_npslp', 'system_nprun', 'system_npwio', 'system_npzom', 'system_npstp', 'system_npswp'],
      stack: true,
      colors: ['#3b82f6', '#22c55e', '#eab308', '#ef4444', '#a855f7', '#06b6d4'],
    },
    {
      id: 'entropy',
      title: 'Kernel entropy',
      ds: ['system_entrop'],
      colors: ['#06b6d4'],
    },
  ],
  summary: [
    { label: 'Load (1m)', ds: 'system_load1', format: 'number' },
    { label: 'Load (5m)', ds: 'system_load5', format: 'number' },
    { label: 'Processes', ds: 'system_nproc', format: 'int' },
    { label: 'Free mem', ds: 'system_mfree', format: 'bytes', unit: 'kB' },
    { label: 'Uptime', ds: 'system_uptime', format: 'duration' },
  ],
};

export default meta;
