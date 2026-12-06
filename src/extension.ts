import * as vscode from 'vscode';
import { getGitInfo } from './gitInfo';
import { getSshInfo } from './sshInfo';
import { OPEN_SETTINGS_COMMAND, REFRESH_COMMAND, StatusBarView } from './statusBar';

function workspaceDir(): string | undefined {
  const file = vscode.window.activeTextEditor?.document.uri;
  const folder = file
    ? vscode.workspace.getWorkspaceFolder(file)
    : vscode.workspace.workspaceFolders?.[0];
  return (folder ?? vscode.workspace.workspaceFolders?.[0])?.uri.fsPath;
}

export function activate(context: vscode.ExtensionContext) {
  const view = new StatusBarView();
  let seq = 0;
  let timer: NodeJS.Timeout | undefined;

  const isEnabled = (setting: string, fallback: boolean) =>
    vscode.workspace.getConfiguration('gitIdentityGuard').get<boolean>(setting, fallback);

  async function refresh(force = false) {
    const id = ++seq;
    const cwd = workspaceDir();
    if (!cwd) return view.hide();

    if (force || !view.hasData) view.loading();
    const git = await getGitInfo(cwd);
    if (id !== seq) return; // a newer refresh superseded this one
    if (!git) return view.hide();

    if (git.remote) {
      if (!view.hasData) view.update(git);
      const user = git.remote.protocol === 'ssh' ? git.remote.user : 'git';
      const ssh = await getSshInfo(git.remote.host, user, force);
      if (id !== seq) return;
      view.update(git, ssh);
    } else {
      view.update(git);
    }
  }

  const schedule = () => {
    clearTimeout(timer);
    timer = setTimeout(() => refresh(), 300);
  };

  const scheduleIf = (setting: string, fallback: boolean) => {
    if (isEnabled(setting, fallback)) schedule();
  };

  context.subscriptions.push(
    view,
    vscode.commands.registerCommand(REFRESH_COMMAND, () => refresh(true)),
    vscode.commands.registerCommand(OPEN_SETTINGS_COMMAND, () =>
      vscode.commands.executeCommand('workbench.action.openSettings', '@ext:local.git-identity-guard')
    ),
    vscode.workspace.onDidChangeConfiguration(e => {
      if (e.affectsConfiguration('gitIdentityGuard')) {
        view.refreshAppearance();
      }
    }),
    vscode.window.onDidChangeWindowState(s => s.focused && scheduleIf('refreshOnWindowFocus', true)),
    vscode.window.onDidChangeActiveTerminal(() => scheduleIf('refreshOnTerminalChange', true)),
    vscode.window.onDidOpenTerminal(() => scheduleIf('refreshOnTerminalChange', true)),
    vscode.window.onDidChangeActiveTextEditor(() => scheduleIf('refreshOnEditorChange', false)),
    vscode.workspace.onDidChangeWorkspaceFolders(() => scheduleIf('refreshOnWorkspaceChange', true))
  );

  for (const folder of vscode.workspace.workspaceFolders ?? []) {
    const watcher = vscode.workspace.createFileSystemWatcher(
      new vscode.RelativePattern(folder, '.git/{HEAD,config}')
    );
    watcher.onDidChange(() => scheduleIf('refreshOnGitFileChange', true));
    watcher.onDidCreate(() => scheduleIf('refreshOnGitFileChange', true));
    watcher.onDidDelete(() => scheduleIf('refreshOnGitFileChange', true));
    context.subscriptions.push(watcher);
  }

  refresh();
}

export function deactivate() {}
