"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = __importStar(require("vscode"));
const gitInfo_1 = require("./gitInfo");
const sshInfo_1 = require("./sshInfo");
const statusBar_1 = require("./statusBar");
function workspaceDir() {
    const file = vscode.window.activeTextEditor?.document.uri;
    const folder = file
        ? vscode.workspace.getWorkspaceFolder(file)
        : vscode.workspace.workspaceFolders?.[0];
    return (folder ?? vscode.workspace.workspaceFolders?.[0])?.uri.fsPath;
}
function activate(context) {
    const view = new statusBar_1.StatusBarView();
    let seq = 0;
    let timer;
    async function refresh(force = false) {
        const id = ++seq;
        const cwd = workspaceDir();
        if (!cwd)
            return view.hide();
        view.loading();
        const git = await (0, gitInfo_1.getGitInfo)(cwd);
        if (id !== seq)
            return; // a newer refresh superseded this one
        if (!git)
            return view.hide();
        // Show local data right away, then enrich with SSH info.
        view.update(git);
        if (git.remote) {
            const user = git.remote.protocol === 'ssh' ? git.remote.user : 'git';
            const ssh = await (0, sshInfo_1.getSshInfo)(git.remote.host, user, force);
            if (id !== seq)
                return;
            view.update(git, ssh);
        }
    }
    const schedule = () => {
        clearTimeout(timer);
        timer = setTimeout(() => refresh(), 300);
    };
    context.subscriptions.push(view, vscode.commands.registerCommand(statusBar_1.REFRESH_COMMAND, () => refresh(true)), vscode.commands.registerCommand(statusBar_1.OPEN_SETTINGS_COMMAND, () => vscode.commands.executeCommand('workbench.action.openSettings', '@ext:local.git-identity-guard')), vscode.workspace.onDidChangeConfiguration(e => {
        if (e.affectsConfiguration('gitIdentityGuard')) {
            view.refreshAppearance();
        }
    }), vscode.window.onDidChangeWindowState(s => s.focused && schedule()), vscode.window.onDidChangeActiveTerminal(schedule), vscode.window.onDidOpenTerminal(schedule), vscode.window.onDidChangeActiveTextEditor(schedule), vscode.workspace.onDidChangeWorkspaceFolders(schedule));
    for (const folder of vscode.workspace.workspaceFolders ?? []) {
        const watcher = vscode.workspace.createFileSystemWatcher(new vscode.RelativePattern(folder, '.git/{HEAD,config}'));
        watcher.onDidChange(schedule);
        watcher.onDidCreate(schedule);
        watcher.onDidDelete(schedule);
        context.subscriptions.push(watcher);
    }
    refresh();
}
function deactivate() { }
//# sourceMappingURL=extension.js.map