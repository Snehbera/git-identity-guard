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
exports.StatusBarView = exports.REFRESH_COMMAND = void 0;
const vscode = __importStar(require("vscode"));
exports.REFRESH_COMMAND = 'gitIdentityGuard.refresh';
class StatusBarView {
    constructor() {
        this.item = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 0);
        this.item.command = exports.REFRESH_COMMAND;
    }
    loading() {
        this.item.text = '$(sync~spin) Git Identity';
        this.item.show();
    }
    hide() {
        this.item.hide();
    }
    update(git, ssh) {
        const parts = [
            `$(repo) ${git.remote?.slug ?? 'no-remote'}`,
            `$(git-branch) ${git.branch || '?'}`,
            `$(account) ${git.name || '?'} <${git.email || '?'}>`
        ];
        if (git.remote?.protocol === 'ssh') {
            parts.push(`$(mark-github) ${ssh?.githubUser ? '@' + ssh.githubUser : 'unauthenticated'}`);
            if (ssh?.keyName)
                parts.push(`$(key) ${ssh.keyName}`);
        }
        else if (git.remote) {
            parts.push('$(globe) https');
        }
        this.item.text = parts.join('  ');
        this.item.tooltip = this.tooltip(git, ssh);
        this.item.show();
    }
    tooltip(git, ssh) {
        const v = (s) => (s ? `\`${s}\`` : '_not set_');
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
            md.appendMarkdown(`**GitHub account:** ${ssh?.githubUser ? v(ssh.githubUser) : `_unauthenticated_ (${ssh?.error ?? 'unknown'})`}\n\n`);
        }
        else if (git.remote?.protocol === 'https') {
            md.appendMarkdown('**Protocol:** `https` (remote URL uses HTTPS, not SSH)\n\n');
            if (ssh?.githubUser) {
                md.appendMarkdown(`**SSH (${git.remote.host}):** ${v('@' + ssh.githubUser)}${ssh.keyName ? ` (${v(ssh.keyName)})` : ''}\n\n`);
                md.appendMarkdown(`_To push via SSH, run:_ \`git remote set-url origin git@${git.remote.host}:${git.remote.slug}.git\`\n\n`);
            }
        }
        md.appendMarkdown('_Click or press `Alt+V` to refresh_');
        return md;
    }
    dispose() {
        this.item.dispose();
    }
}
exports.StatusBarView = StatusBarView;
//# sourceMappingURL=statusBar.js.map