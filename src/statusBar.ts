import * as vscode from 'vscode';
import { GitInfo } from './gitInfo';
import { SshInfo } from './sshInfo';

export const REFRESH_COMMAND = 'gitIdentityGuard.refresh';

export class StatusBarView implements vscode.Disposable {
  private item: vscode.StatusBarItem;

  constructor() {
    this.item = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 0);
    this.item.command = REFRESH_COMMAND;
  }

  loading() {
    this.item.text = '$(sync~spin) Git Identity';
    this.item.show();
  }

  hide() {
    this.item.hide();
  }

  update(git: GitInfo, ssh?: SshInfo) {
    const parts = [
      `$(repo) ${git.remote?.slug ?? 'no-remote'}`,
      `$(git-branch) ${git.branch || '?'}`,
      `$(account) ${git.name || '?'} <${git.email || '?'}>`
    ];
    if (git.remote?.protocol === 'ssh') {
      parts.push(`$(mark-github) ${ssh?.githubUser ? '@' + ssh.githubUser : 'unauthenticated'}`);
      if (ssh?.keyName) parts.push(`$(key) ${ssh.keyName}`);
    } else if (git.remote) {
      parts.push('$(globe) https');
    }
    this.item.text = parts.join('  ');
    this.item.tooltip = this.tooltip(git, ssh);
    this.item.show();
  }

  private tooltip(git: GitInfo, ssh?: SshInfo): vscode.MarkdownString {
    const v = (s: string) => (s ? `\`${s}\`` : '_not set_');
    const md = new vscode.MarkdownString(undefined, true);
    md.appendMarkdown('**Git Identity Guard**\n\n');
    md.appendMarkdown('| | Local | Global |\n|---|---|---|\n');
    md.appendMarkdown(`| user.name | ${v(git.localName)} | ${v(git.globalName)} |\n`);
    md.appendMarkdown(`| user.email | ${v(git.localEmail)} | ${v(git.globalEmail)} |\n\n`);
    md.appendMarkdown(`**Branch:** ${v(git.branch)}\n\n`);
    md.appendMarkdown(`**Remote:** ${v(git.remoteUrl)}\n\n`);
    if (git.remote?.protocol === 'ssh') {
      md.appendMarkdown(`**SSH host:** ${v(git.remote.host)}\n\n`);
      md.appendMarkdown(`**Identity file:** ${v(ssh?.identityFile ?? '')}\n\n`);
      md.appendMarkdown(
        `**GitHub account:** ${ssh?.githubUser ? v(ssh.githubUser) : `_unauthenticated_ (${ssh?.error ?? 'unknown'})`}\n\n`
      );
    } else if (git.remote?.protocol === 'https') {
      md.appendMarkdown('**Protocol:** `https` (remote URL uses HTTPS, not SSH)\n\n');
      if (ssh?.githubUser) {
        md.appendMarkdown(
          `**SSH (${git.remote.host}):** ${v('@' + ssh.githubUser)}${ssh.keyName ? ` (${v(ssh.keyName)})` : ''}\n\n`
        );
        md.appendMarkdown(
          `_To push via SSH, run:_ \`git remote set-url origin git@${git.remote.host}:${git.remote.slug}.git\`\n\n`
        );
      }
    }
    md.appendMarkdown('_Click or press `Alt+V` to refresh_');
    return md;
  }

  dispose() {
    this.item.dispose();
  }
}
