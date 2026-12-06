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
  const [configRes, branchRes, pushUrl, fetchUrl] = await Promise.all([
    exec('git', ['config', '--list', '--show-scope'], cwd),
    git(['branch', '--show-current'], cwd),
    git(['remote', 'get-url', '--push', 'origin'], cwd),
    git(['remote', 'get-url', 'origin'], cwd)
  ]);

  // Outside a git work tree, `git config --local` / repo check fails or has no local scope;
  // verify cleanly only if needed, or check rev-parse if configRes had errors.
  if (configRes.err && !configRes.out) return undefined;

  let localName = '';
  let localEmail = '';
  let globalName = '';
  let globalEmail = '';
  let effectiveName = '';
  let effectiveEmail = '';
  let localUrl = '';
  let globalUrl = '';

  for (const line of configRes.out.split(/\r?\n/)) {
    const tab = line.indexOf('\t');
    if (tab === -1) continue;
    const scope = line.slice(0, tab);
    const rest = line.slice(tab + 1);
    const eq = rest.indexOf('=');
    if (eq === -1) continue;
    const key = rest.slice(0, eq).toLowerCase();
    const val = rest.slice(eq + 1);

    if (key === 'user.name') {
      effectiveName = val;
      if (scope === 'local') localName = val;
      else if (scope === 'global') globalName = val;
    } else if (key === 'user.email') {
      effectiveEmail = val;
      if (scope === 'local') localEmail = val;
      else if (scope === 'global') globalEmail = val;
    } else if (key === 'remote.origin.url') {
      if (scope === 'local') localUrl = val;
      else if (scope === 'global') globalUrl = val;
    }
  }

  let branch = branchRes;
  if (!branch) {
    // Detached HEAD or non-git directory check
    const inRepo = await git(['rev-parse', '--is-inside-work-tree'], cwd);
    if (inRepo !== 'true') return undefined;
    branch = await git(['rev-parse', '--abbrev-ref', 'HEAD'], cwd);
  }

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
