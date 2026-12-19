import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const NEXT_HEADERS_MOCK = pathToFileURL(path.join(ROOT_DIR, 'tests', 'mocks', 'next-headers.mjs')).href;
const ESM_PREFIXES = [
  path.join(ROOT_DIR, 'lib'),
  path.join(ROOT_DIR, 'app'),
  path.join(ROOT_DIR, 'components'),
];

function resolveFilePath(candidate) {
  const attempts = [
    candidate,
    `${candidate}.js`,
    `${candidate}.mjs`,
    path.join(candidate, 'index.js'),
    path.join(candidate, 'index.mjs'),
  ];
  for (const full of attempts) {
    if (fs.existsSync(full) && fs.statSync(full).isFile()) {
      return pathToFileURL(full).href;
    }
  }
  return null;
}

export async function resolve(specifier, context, nextResolve) {
  if (specifier === 'next/headers') {
    return { url: NEXT_HEADERS_MOCK, shortCircuit: true };
  }
  if (specifier === 'next/server') {
    return nextResolve('next/server.js', context);
  }

  if (specifier.startsWith('@/')) {
    const resolved = resolveFilePath(path.join(ROOT_DIR, specifier.slice(2)));
    if (resolved) return { url: resolved, shortCircuit: true };
  }

  if ((specifier.startsWith('./') || specifier.startsWith('../')) && context.parentURL?.startsWith('file:')) {
    const parentDir = path.dirname(fileURLToPath(context.parentURL));
    const resolved = resolveFilePath(path.resolve(parentDir, specifier));
    if (resolved) return { url: resolved, shortCircuit: true };
  }

  return nextResolve(specifier, context);
}

export async function load(url, context, nextLoad) {
  if (url.startsWith('file:') && url.endsWith('.js')) {
    const filePath = fileURLToPath(url);
    if (ESM_PREFIXES.some((prefix) => filePath.startsWith(prefix)) || filePath === path.join(ROOT_DIR, 'proxy.js')) {
      const source = fs.readFileSync(filePath, 'utf8');
      return { format: 'module', source, shortCircuit: true };
    }
  }
  return nextLoad(url, context);
}
