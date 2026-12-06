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

const TTL_MS = 60_000;
const cache = new Map<string, { at: number; info: SshInfo }>();

const expand = (p: string) => (p.startsWith('~') ? path.join(os.homedir(), p.slice(1)) : p);

async function resolveIdentityFile(host: string, user: string): Promise<string> {
  const { out } = await exec('ssh', ['-G', `${user}@${host}`]);
  const files = out
    .split(/\r?\n/)
    .filter(l => l.toLowerCase().startsWith('identityfile '))
    .map(l => expand(l.slice('identityfile '.length).trim()));
  return files.find(f => fs.existsSync(f)) ?? files[0] ?? '';
}

export async function getSshInfo(host: string, user = 'git', force = false): Promise<SshInfo> {
  const key = `${user}@${host}`;
  const hit = cache.get(key);
  if (!force && hit && Date.now() - hit.at < TTL_MS) return hit.info;

  const identityFile = await resolveIdentityFile(host, user);
  const { out, err } = await exec(
    'ssh',
    ['-T', '-o', 'BatchMode=yes', '-o', 'ConnectTimeout=5', `${user}@${host}`],
    undefined,
    8000
  );

  // GitHub prints "Hi <username>! You've successfully authenticated..." to stderr (exit code 1).
  const text = `${err}\n${out}`;
  const m = text.match(/Hi ([^!\s]+)!/);

  const info: SshInfo = {
    identityFile,
    keyName: identityFile ? path.basename(identityFile) : '',
    githubUser: m ? m[1] : '',
    error: m ? undefined : text.split('\n').find(l => l.trim()) || 'No response'
  };
  cache.set(key, { at: Date.now(), info });
  return info;
}
