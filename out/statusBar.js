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
exports.StatusBarView = exports.OPEN_SETTINGS_COMMAND = exports.REFRESH_COMMAND = void 0;
const vscode = __importStar(require("vscode"));
exports.REFRESH_COMMAND = 'gitIdentityGuard.refresh';
exports.OPEN_SETTINGS_COMMAND = 'gitIdentityGuard.openSettings';
const WARNING_BG = new vscode.ThemeColor('statusBarItem.warningBackground');
const ERROR_BG = new vscode.ThemeColor('statusBarItem.errorBackground');
class StatusBarView {
    constructor() {
        this.alignment = this.configuredAlignment();
        this.item = this.createItem(this.alignment);
    }
    configuredAlignment() {
        const pos = vscode.workspace.getConfiguration('gitIdentityGuard').get('alignment', 'left');
        return pos === 'right' ? vscode.StatusBarAlignment.Right : vscode.StatusBarAlignment.Left;
    }
    createItem(alignment) {
        const item = vscode.window.createStatusBarItem(alignment, 0);
        item.command = exports.REFRESH_COMMAND;
        item.name = 'Git Identity Guard';
        return item;
    }
    ensureAlignment() {
        const desired = this.configuredAlignment();
        if (desired !== this.alignment) {
            this.item.dispose();
            this.alignment = desired;
            this.item = this.createItem(desired);
        }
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
    update(git, ssh) {
        this.lastGit = git;
        this.lastSsh = ssh;
        this.ensureAlignment();
        const cfg = vscode.workspace.getConfiguration('gitIdentityGuard');
        const parts = [];
        if (cfg.get('showRepo', true)) {
            parts.push(`$(repo) ${git.remote?.slug ?? 'no-remote'}`);
        }
        if (cfg.get('showBranch', true)) {
            parts.push(`$(git-branch) ${git.branch || '?'}`);
        }
        if (cfg.get('showIdentity', true)) {
            parts.push(`$(account) ${git.name || '?'} <${git.email || '?'}>`);
        }
        if (git.remote?.protocol === 'ssh') {
            parts.push(`$(mark-github) ${ssh?.githubUser ? '@' + ssh.githubUser : 'unauthenticated'}`);
            if (cfg.get('showKey', true) && ssh?.keyName) {
                parts.push(`$(key) ${ssh.keyName}`);
            }
        }
        else if (git.remote) {
            parts.push('$(globe) https');
        }
        this.item.text = parts.length ? parts.join('  ') : '$(shield) Git Identity';
        this.applyTheme(git, ssh);
        this.item.tooltip = this.tooltip(git, ssh);
        this.item.show();
    }
    applyTheme(git, ssh) {
        const cfg = vscode.workspace.getConfiguration('gitIdentityGuard');
        const theme = cfg.get('theme', 'smart');
        let color;
        let backgroundColor;
        switch (theme) {
            case 'smart': {
                if (!git.name || !git.email) {
                    backgroundColor = ERROR_BG;
                }
                else if (git.remote?.protocol === 'https' ||
                    (git.remote?.protocol === 'ssh' && ssh && !ssh.githubUser)) {
                    backgroundColor = WARNING_BG;
                }
                else if (git.remote?.protocol === 'ssh' && ssh?.githubUser) {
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
                const bg = cfg.get('backgroundStyle', 'none');
                if (bg === 'warning') {
                    backgroundColor = WARNING_BG;
                }
                else if (bg === 'error') {
                    backgroundColor = ERROR_BG;
                }
                else {
                    const customColor = cfg.get('textColor', '#34D399').trim();
                    if (customColor)
                        color = customColor;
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
    tooltip(git, ssh) {
        const v = (s) => (s ? `\`${s}\`` : '_not set_');
        const md = new vscode.MarkdownString(undefined, true);
        md.isTrusted = true;
        md.appendMarkdown('**Git Identity Guard**\n\n');
        md.appendMarkdown('| | Local | Global |\n|---|---|---|\n');
        md.appendMarkdown(`| user.name | ${v(git.localName)} | ${v(git.globalName)} |\n`);
        md.appendMarkdown(`| user.email | ${v(git.localEmail)} | ${v(git.globalEmail)} |\n\n`);
        md.appendMarkdown(`**Branch:** ${v(git.branch)}\n\n`);
        md.appendMarkdown(`**Remote:** ${v(git.remoteUrl)}\n\n`);
        if (git.remote?.protocol === 'ssh') {
            md.appendMarkdown(`**SSH host:** ${v(git.remote.host)}\n\n`);
            md.appendMarkdown(`**Identity file:** ${v(ssh?.identityFile ?? '')}\n\n`);
            md.appendMarkdown(`**GitHub account:** ${ssh?.githubUser ? v(ssh.githubUser) : `_unauthenticated_ (${ssh?.error ?? 'unknown'})`}\n\n`);
        }
        else if (git.remote?.protocol === 'https') {
            md.appendMarkdown('**Protocol:** `https` (remote URL uses HTTPS, not SSH)\n\n');
            if (ssh?.githubUser) {
                md.appendMarkdown(`**SSH (${git.remote.host}):** ${v('@' + ssh.githubUser)}${ssh.keyName ? ` (${v(ssh.keyName)})` : ''}\n\n`);
                md.appendMarkdown(`_To push via SSH, run:_ \`git remote set-url origin git@${git.remote.host}:${git.remote.slug}.git\`\n\n`);
            }
        }
        md.appendMarkdown(`_Click or press \`Alt+V\` to refresh_ · [$(gear) Settings](command:${exports.OPEN_SETTINGS_COMMAND})`);
        return md;
    }
    dispose() {
        this.item.dispose();
    }
}
exports.StatusBarView = StatusBarView;
//# sourceMappingURL=statusBar.js.map