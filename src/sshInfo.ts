import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { exec } from './gitInfo';

export interface SshInfo {
  identityFile: string; // full path
  keyName: string; // basename
  githubUser: string; // '' if not authenticated / unreachable
  error?: string;
}

const cache = new Map<string, SshInfo>();
const inFlight = new Map<string, Promise<SshInfo>>();

const expand = (p: string) => (p.startsWith('~') ? path.join(os.homedir(), p.slice(1)) : p);

async function resolveIdentityFile(host: string, user: string): Promise<string> {
  const { out } = await exec('ssh', ['-G', `${user}@${host}`]);
  const files = out
    .split(/\r?\n/)
    .filter(l => l.toLowerCase().startsWith('identityfile '))
    .map(l => expand(l.slice('identityfile '.length).trim()));
  return files.find(f => fs.existsSync(f)) ?? files[0] ?? '';
}

export function getSshInfo(host: string, user = 'git', force = false): Promise<SshInfo> {
  const key = `${user}@${host}`;
  if (!force) {
    const hit = cache.get(key);
    if (hit) return Promise.resolve(hit);
  }

  const pending = inFlight.get(key);
  if (pending) return pending;

  const task = (async (): Promise<SshInfo> => {
    const [identityFile, { out, err }] = await Promise.all([
      resolveIdentityFile(host, user),
      exec(
        'ssh',
        ['-T', '-o', 'BatchMode=yes', '-o', 'ConnectTimeout=3', `${user}@${host}`],
        undefined,
        4000
      )
    ]);

    // GitHub prints "Hi <username>! You've successfully authenticated..." to stderr (exit code 1).
    const text = `${err}\n${out}`;
    const m = text.match(/Hi ([^!\s]+)!/);

    const info: SshInfo = {
      identityFile,
      keyName: identityFile ? path.basename(identityFile) : '',
      githubUser: m ? m[1] : '',
      error: m ? undefined : text.split('\n').find(l => l.trim()) || 'No response'
    };
    cache.set(key, info);
    return info;
  })().finally(() => {
    inFlight.delete(key);
  });

  inFlight.set(key, task);
  return task;
}
