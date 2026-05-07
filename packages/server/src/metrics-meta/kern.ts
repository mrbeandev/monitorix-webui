import type { ModuleMeta } from '../types.js';

const meta: ModuleMeta = {
  charts: [
    {
      id: 'cpu',
      title: 'CPU usage (global)',
      ds: ['kern_user', 'kern_nice', 'kern_sys', 'kern_iow', 'kern_irq', 'kern_sirq', 'kern_steal', 'kern_guest', 'kern_idle'],
      unit: '%',
      stack: true,
      yMax: 100,
      colors: ['#3b82f6', '#06b6d4', '#ef4444', '#f97316', '#eab308', '#a855f7', '#ec4899', '#84cc16', '#475569'],
    },
    {
      id: 'context',
      title: 'Context switches & forks',
      ds: ['kern_cs', 'kern_forks', 'kern_vforks'],
      colors: ['#3b82f6', '#22c55e', '#a855f7'],
    },
    {
      id: 'kernel-tables',
      title: 'Kernel table usage',
      ds: ['kern_dentry', 'kern_file', 'kern_inode'],
      unit: '%',
      yMax: 100,
      colors: ['#3b82f6', '#22c55e', '#f97316'],
    },
  ],
  summary: [
    { label: 'CPU user', ds: 'kern_user', format: 'percent' },
    { label: 'CPU sys', ds: 'kern_sys', format: 'percent' },
    { label: 'CPU iowait', ds: 'kern_iow', format: 'percent' },
    { label: 'CPU idle', ds: 'kern_idle', format: 'percent' },
  ],
};

export default meta;
