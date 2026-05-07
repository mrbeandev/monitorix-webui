import type { ModuleMeta } from '../types.js';
import system from './system.js';
import kern from './kern.js';
import proc from './proc.js';
import net from './net.js';
import fs from './fs.js';

const registry: Record<string, ModuleMeta> = {
  system,
  kern,
  proc,
  net,
  fs,
};

export function getModuleMeta(name: string): ModuleMeta | undefined {
  return registry[name];
}

export function isTier1(name: string): boolean {
  return name in registry;
}
