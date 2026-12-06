# Git Identity Guard

Always know **which Git identity, remote protocol, and SSH/GitHub account** you are about to commit and push with—right from the VS Code status bar.

---

## Features

- **Repository & Branch**: Displays the current repository slug (`owner/repo`) and active branch.
- **Effective Git Identity**: Shows the active `user.name` and `user.email` (respecting local, global, and `includeIf` rules), with a local-vs-global comparison table in the hover tooltip.
- **Protocol & Rewrite Awareness**: Resolves `git remote get-url` (including `url.*.insteadOf` and `pushInsteadOf` rewrites) to accurately distinguish **SSH** vs **HTTPS** remotes.
- **SSH & GitHub Verification**:
  - For **SSH** remotes, displays the authenticated `@username` (via `ssh -T`) and the resolved SSH identity key filename (via `ssh -G`).
  - For **HTTPS** remotes, shows `https` in the status bar and reports any authenticated SSH identity for that host in the tooltip, along with the command to switch to SSH.
- **Automatic & On-Demand Refresh**: Updates automatically on window focus, terminal/editor switches, and `.git/HEAD` or `.git/config` changes—or refresh anytime with `Alt+V`.

---

## Status Bar Indicators

| Segment | Meaning |
|---|---|
| `owner/repo` | Remote repository slug |
| `main` | Current Git branch |
| `name <email>` | Effective Git commit author |
| `@username` + `key` | Authenticated SSH GitHub account and identity file (for SSH remotes) |
| `https` | Remote uses HTTPS (hover tooltip shows SSH status if available) |

---

## Commands & Shortcuts

| Command | Shortcut | Description |
|---|---|---|
| **Git Identity Guard: Refresh** (`gitIdentityGuard.refresh`) | `Alt+V` | Force-refresh Git and SSH identity info (bypasses the SSH cache) |
| **Git Identity Guard: Open Settings** (`gitIdentityGuard.openSettings`) | — | Open the extension's Settings page directly |

You can also click the status bar item to refresh, or click **Settings** in its hover tooltip.

---

## Settings & Themes

Open **Settings** → **Extensions** → **Git Identity Guard** (or run **Git Identity Guard: Open Settings**) to customize the UI:

| Setting | Default | Description |
|---|---|---|
| `gitIdentityGuard.theme` | `smart` | Theme preset: `smart` (dynamic attention colors), `default`, `emerald`, `cyan`, `amber`, `warning`, `error`, or `custom` |
| `gitIdentityGuard.backgroundStyle` | `none` | Background highlight (`none`, `warning`, `error`) when `theme` is `custom` |
| `gitIdentityGuard.textColor` | `#34D399` | Custom hex text color when `theme` is `custom` and `backgroundStyle` is `none` |
| `gitIdentityGuard.alignment` | `left` | Status bar alignment (`left` or `right`) |
| `gitIdentityGuard.showRepo` | `true` | Show repository slug (`owner/repo`) |
| `gitIdentityGuard.showBranch` | `true` | Show current branch |
| `gitIdentityGuard.showIdentity` | `true` | Show `user.name <user.email>` |
| `gitIdentityGuard.showKey` | `true` | Show SSH identity key filename |
| `gitIdentityGuard.showActiveConfig` | `true` | Show the Active Git identity row in the hover tooltip |
| `gitIdentityGuard.showLocalConfig` | `true` | Show the Local (`.git/config`) row in the hover tooltip |
| `gitIdentityGuard.showGlobalConfig` | `true` | Show the Global (`~/.gitconfig`) row in the hover tooltip |
| `gitIdentityGuard.refreshOnWindowFocus` | `true` | Refresh when the VS Code window regains focus |
| `gitIdentityGuard.refreshOnTerminalChange` | `true` | Refresh when opening or switching terminals |
| `gitIdentityGuard.refreshOnEditorChange` | `false` | Refresh when switching editor tabs (useful for multi-root workspaces) |
| `gitIdentityGuard.refreshOnWorkspaceChange` | `true` | Refresh when workspace folders are added or removed |
| `gitIdentityGuard.refreshOnGitFileChange` | `true` | Refresh when `.git/HEAD` or `.git/config` changes |

---

## Requirements

- **Node.js** (18+) & **npm** (for building locally)
- **VS Code** `1.80.0` or newer
- `git` available in `PATH`
- `ssh` available in `PATH` (for SSH key and GitHub account detection)

---

## Local Setup & Installation in VS Code

### 1. Clone and Build Locally

```bash
git clone <your-repo-url> git-identity-guard
cd git-identity-guard
npm install
npm run compile
```

### 2. Run in Development Mode (Quick Test)

1. Open the `git-identity-guard` folder in VS Code.
2. Press `F5` (or run **Run → Start Debugging**).
3. A new **Extension Development Host** window will open with **Git Identity Guard** active in the status bar.

### 3. Package & Install Permanently in VS Code (`.vsix`)

1. Package the extension into a `.vsix` file using `vsce`:
   ```bash
   npx @vscode/vsce package
   ```
   This generates `git-identity-guard-0.1.0.vsix` in the project root.
2. Install it into VS Code via CLI:
   ```bash
   code --install-extension git-identity-guard-0.1.0.vsix
   ```
   *Or in VS Code UI:* Open the **Extensions** sidebar (`Ctrl+Shift+X`) → click **`...`** (Views and More Actions) → **Install from VSIX...** → select `git-identity-guard-0.1.0.vsix`.
3. Reload VS Code (**Developer: Reload Window**) if prompted.
