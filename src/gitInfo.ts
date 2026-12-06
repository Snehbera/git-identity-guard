import { execFile } from 'child_process';

export interface RemoteInfo {
  protocol: 'ssh' | 'https';
  host: string;
  user: string;
  slug: string; // owner/repo
}

export interface GitInfo {
  branch: string;
  localName: string;
  localEmail: string;
  globalName: string;
  globalEmail: string;
  name: string;
  email: string;
  remoteUrl: string;
  remote?: RemoteInfo;
}

/** Runs a command; never rejects. Returns trimmed stdout and stderr. */
export function exec(
  cmd: string,
  args: string[],
  cwd?: string,
  timeout = 5000
): Promise<{ out: string; err: string }> {
  return new Promise(resolve => {
    execFile(cmd, args, { cwd, timeout, windowsHide: true }, (_e, stdout, stderr) =>
      resolve({ out: String(stdout ?? '').trim(), err: String(stderr ?? '').trim() })
    );
  });
}

const git = async (args: string[], cwd: string) => (await exec('git', args, cwd)).out;

export function parseRemote(url: string): RemoteInfo | undefined {
  let m = url.match(/^https?:\/\/(?:[^@/]+@)?([^/:]+)(?::\d+)?\/(.+?)(?:\.git)?\/?$/);
  if (m) return { protocol: 'https', host: m[1], user: '', slug: m[2] };

  m = url.match(/^ssh:\/\/(?:([^@/]+)@)?([^:/]+)(?::\d+)?\/(.+?)(?:\.git)?\/?$/);
  if (m) return { protocol: 'ssh', host: m[2], user: m[1] || 'git', slug: m[3] };

  m = url.match(/^(?:([^@]+)@)?([^:/]+):(?!\/\/)(.+?)(?:\.git)?\/?$/);
  if (m) return { protocol: 'ssh', host: m[2], user: m[1] || 'git', slug: m[3] };

  return undefined;
}

export async function getGitInfo(cwd: string): Promise<GitInfo | undefined> {
  const inRepo = await git(['rev-parse', '--is-inside-work-tree'], cwd);
  if (inRepo !== 'true') return undefined;

  const [
    localName,
    localEmail,
    globalName,
    globalEmail,
    effectiveName,
    effectiveEmail,
    localUrl,
    globalUrl,
    pushUrl,
    fetchUrl
  ] = await Promise.all([
    git(['config', '--local', '--get', 'user.name'], cwd),
    git(['config', '--local', '--get', 'user.email'], cwd),
    git(['config', '--global', '--get', 'user.name'], cwd),
    git(['config', '--global', '--get', 'user.email'], cwd),
    git(['config', '--get', 'user.name'], cwd),
    git(['config', '--get', 'user.email'], cwd),
    git(['config', '--local', '--get', 'remote.origin.url'], cwd),
    git(['config', '--global', '--get', 'remote.origin.url'], cwd),
    git(['remote', 'get-url', '--push', 'origin'], cwd),
    git(['remote', 'get-url', 'origin'], cwd)
  ]);

  let branch = await git(['rev-parse', '--abbrev-ref', 'HEAD'], cwd);
  if (!branch) branch = await git(['symbolic-ref', '--short', 'HEAD'], cwd); // no commits yet

  const remoteUrl = pushUrl || fetchUrl || localUrl || globalUrl;
  return {
    branch,
    localName,
    localEmail,
    globalName,
    globalEmail,
    name: effectiveName || localName || globalName,
    email: effectiveEmail || localEmail || globalEmail,
    remoteUrl,
    remote: remoteUrl ? parseRemote(remoteUrl) : undefined
  };
}
