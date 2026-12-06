import * as vscode from 'vscode';
import { GitInfo } from './gitInfo';
import { SshInfo } from './sshInfo';

export const REFRESH_COMMAND = 'gitIdentityGuard.refresh';
export const OPEN_SETTINGS_COMMAND = 'gitIdentityGuard.openSettings';

type ThemePreset = 'smart' | 'default' | 'emerald' | 'cyan' | 'amber' | 'warning' | 'error' | 'custom';
type BackgroundStyle = 'none' | 'warning' | 'error';

const WARNING_BG = new vscode.ThemeColor('statusBarItem.warningBackground');
const ERROR_BG = new vscode.ThemeColor('statusBarItem.errorBackground');

export class StatusBarView implements vscode.Disposable {
  private item: vscode.StatusBarItem;
  private alignment: vscode.StatusBarAlignment;
  private lastGit?: GitInfo;
  private lastSsh?: SshInfo;

  constructor() {
    this.alignment = this.configuredAlignment();
    this.item = this.createItem(this.alignment);
  }

  private configuredAlignment(): vscode.StatusBarAlignment {
    const pos = vscode.workspace.getConfiguration('gitIdentityGuard').get<string>('alignment', 'left');
    return pos === 'right' ? vscode.StatusBarAlignment.Right : vscode.StatusBarAlignment.Left;
  }

  private createItem(alignment: vscode.StatusBarAlignment): vscode.StatusBarItem {
    const item = vscode.window.createStatusBarItem(alignment, 0);
    item.command = REFRESH_COMMAND;
    item.name = 'Git Identity Guard';
    return item;
  }

  private ensureAlignment() {
    const desired = this.configuredAlignment();
    if (desired !== this.alignment) {
      this.item.dispose();
      this.alignment = desired;
      this.item = this.createItem(desired);
    }
  }

  get hasData(): boolean {
    return Boolean(this.lastGit);
  }

  loading() {
    this.ensureAlignment();
    this.item.text = '$(sync~spin) Git Identity';
    this.item.show();
  }

  hide() {
    this.lastGit = undefined;
    this.lastSsh = undefined;
    this.item.hide();
  }

  refreshAppearance() {
    if (this.lastGit) {
      this.update(this.lastGit, this.lastSsh);
    }
  }

  update(git: GitInfo, ssh?: SshInfo) {
    this.lastGit = git;
    this.lastSsh = ssh;
    this.ensureAlignment();

    const cfg = vscode.workspace.getConfiguration('gitIdentityGuard');
    const parts: string[] = [];

    if (cfg.get<boolean>('showRepo', true)) {
      parts.push(`$(repo) ${git.remote?.slug ?? 'no-remote'}`);
    }
    if (cfg.get<boolean>('showBranch', true)) {
      parts.push(`$(git-branch) ${git.branch || '?'}`);
    }
    if (cfg.get<boolean>('showIdentity', true)) {
      parts.push(`$(account) ${git.name || '?'} <${git.email || '?'}>`);
    }

    if (git.remote?.protocol === 'ssh') {
      parts.push(`$(mark-github) ${ssh?.githubUser ? '@' + ssh.githubUser : 'unauthenticated'}`);
      if (cfg.get<boolean>('showKey', true) && ssh?.keyName) {
        parts.push(`$(key) ${ssh.keyName}`);
      }
    } else if (git.remote) {
      parts.push('$(globe) https');
    }

    this.item.text = parts.length ? parts.join('  ') : '$(shield) Git Identity';
    this.applyTheme(git, ssh);
    this.item.tooltip = this.tooltip(git, ssh);
    this.item.show();
  }

  private applyTheme(git: GitInfo, ssh?: SshInfo) {
    const cfg = vscode.workspace.getConfiguration('gitIdentityGuard');
    const theme = cfg.get<ThemePreset>('theme', 'smart');

    let color: string | undefined;
    let backgroundColor: vscode.ThemeColor | undefined;

    switch (theme) {
      case 'smart': {
        if (!git.name || !git.email) {
          backgroundColor = ERROR_BG;
        } else if (
          git.remote?.protocol === 'https' ||
          (git.remote?.protocol === 'ssh' && ssh && !ssh.githubUser)
        ) {
          backgroundColor = WARNING_BG;
        } else if (git.remote?.protocol === 'ssh' && ssh?.githubUser) {
          color = '#34D399';
        }
        break;
      }
      case 'emerald':
        color = '#34D399';
        break;
      case 'cyan':
        color = '#38BDF8';
        break;
      case 'amber':
        color = '#FBBF24';
        break;
      case 'warning':
        backgroundColor = WARNING_BG;
        break;
      case 'error':
        backgroundColor = ERROR_BG;
        break;
      case 'custom': {
        const bg = cfg.get<BackgroundStyle>('backgroundStyle', 'none');
        if (bg === 'warning') {
          backgroundColor = WARNING_BG;
        } else if (bg === 'error') {
          backgroundColor = ERROR_BG;
        } else {
          const customColor = cfg.get<string>('textColor', '#34D399').trim();
          if (customColor) color = customColor;
        }
        break;
      }
      case 'default':
      default:
        break;
    }

    this.item.backgroundColor = backgroundColor;
    // VS Code overrides `color` when `backgroundColor` is set to preserve contrast.
    this.item.color = backgroundColor ? undefined : color;
  }

  private tooltip(git: GitInfo, ssh?: SshInfo): vscode.MarkdownString {
    const esc = (s: string) => s.replace(/\|/g, '\\|');
    const v = (s: string) => (s ? `\`${esc(s)}\`` : '_not set_');

    const md = new vscode.MarkdownString(undefined, true);
    md.isTrusted = true;
    md.supportHtml = true;

    let badge = '<span style="color:#94A3B8;">$(repo) Local Only</span>';
    if (!git.name || !git.email) {
      badge = '<span style="color:#F87171;">$(error) Identity Incomplete</span>';
    } else if (git.remote?.protocol === 'ssh') {
      badge = ssh?.githubUser
        ? '<span style="color:#34D399;">$(pass-filled) SSH Authenticated</span>'
        : '<span style="color:#FBBF24;">$(warning) SSH Unauthenticated</span>';
    } else if (git.remote?.protocol === 'https') {
      badge = '<span style="color:#FBBF24;">$(globe) HTTPS Remote</span>';
    }

    md.appendMarkdown(`### $(shield) Git Identity Guard &nbsp; ${badge}\n\n`);

    const cfg = vscode.workspace.getConfiguration('gitIdentityGuard');
    const rows: string[] = [];
    if (cfg.get<boolean>('showActiveConfig', true)) {
      rows.push(`| **Active** | ${v(git.name)} | ${v(git.email)} |`);
    }
    if (cfg.get<boolean>('showLocalConfig', true)) {
      rows.push(`| **Local** | ${v(git.localName)} | ${v(git.localEmail)} |`);
    }
    if (cfg.get<boolean>('showGlobalConfig', true)) {
      rows.push(`| **Global** | ${v(git.globalName)} | ${v(git.globalEmail)} |`);
    }

    if (rows.length > 0) {
      md.appendMarkdown('| Scope | user.name | user.email |\n|---|---|---|\n');
      md.appendMarkdown(`${rows.join('\n')}\n\n`);
    }

    md.appendMarkdown('---\n\n');
    if (git.remote?.slug) {
      md.appendMarkdown(`$(repo) **Repo:** ${v(git.remote.slug)}\n\n`);
    }
    md.appendMarkdown(`$(git-branch) **Branch:** ${v(git.branch)}\n\n`);
    md.appendMarkdown(`$(link) **Remote:** ${v(git.remoteUrl)}\n\n`);

    if (git.remote?.protocol === 'ssh') {
      md.appendMarkdown('---\n\n');
      md.appendMarkdown(`$(server) **SSH Host:** ${v(git.remote.host)}\n\n`);
      md.appendMarkdown(`$(key) **Identity File:** ${v(ssh?.identityFile ?? '')}\n\n`);
      md.appendMarkdown(
        `$(mark-github) **Account:** ${
          ssh?.githubUser
            ? `<span style="color:#34D399;">${v('@' + ssh.githubUser)}</span>`
            : `<span style="color:#FBBF24;">_unauthenticated_</span> (${esc(ssh?.error ?? 'unknown')})`
        }\n\n`
      );
    } else if (git.remote?.protocol === 'https') {
      md.appendMarkdown('---\n\n');
      md.appendMarkdown('$(warning) **Protocol:** `https` — push/pull uses HTTPS, not SSH\n\n');
      if (ssh?.githubUser) {
        md.appendMarkdown(
          `$(mark-github) **SSH Ready (${esc(git.remote.host)}):** ${v('@' + ssh.githubUser)}${
            ssh.keyName ? ` · $(key) ${v(ssh.keyName)}` : ''
          }\n\n`
        );
        md.appendMarkdown(
          `_Switch to SSH:_ \`git remote set-url origin git@${git.remote.host}:${git.remote.slug}.git\`\n\n`
        );
      }
    }

    md.appendMarkdown('---\n\n');
    md.appendMarkdown(
      `[$(sync) Refresh (Alt+V)](command:${REFRESH_COMMAND}) &nbsp;·&nbsp; [$(gear) Settings](command:${OPEN_SETTINGS_COMMAND})`
    );
    return md;
  }

  dispose() {
    this.item.dispose();
  }
}
