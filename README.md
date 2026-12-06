# Git Identity Guard

A minimal VS Code extension (TypeScript) that shows your Git and SSH identity in the status bar, so you can check who you are before you commit or push to GitHub.

## What it shows

A single status bar item (bottom left):

```
owner/repo  main  Name <email>  @githubuser  id_ed25519_work
```

| Part | Source |
|---|---|
| Repository (`owner/repo`) | Parsed from `remote.origin.url` |
| Branch | `git rev-parse --abbrev-ref HEAD` |
| `user.name` / `user.email` | `git config --local`, falling back to `--global` |
| GitHub username | `ssh -T -o BatchMode=yes git@<host>`, parsed from `Hi <username>!` |
| SSH key name | `IdentityFile` resolved with `ssh -G <host>` |

**Hover** the item to see a summary of local vs global config, branch, remote URL, SSH host, identity file and authenticated GitHub account.

**Click** the item to refresh immediately (this also bypasses the SSH cache).

## Auto-refresh

The status updates automatically when:

- the workspace opens
- `.git/HEAD` or `.git/config` changes (branch switch, config edit)
- the window regains focus
- a terminal opens or the active terminal changes
- the active editor or workspace folders change

Refreshes are debounced (300 ms). The SSH check is cached for 60 seconds per host.

## Scope

Intentionally minimal: no webview, no Git hooks, no commit blocking, no multi-profile UI. Everything is resolved locally by running `git` and `ssh`.

## Project structure

```
git-identity-guard/
├── .vscode/launch.json   # F5 "Run Extension" config
├── package.json          # extension manifest + scripts
├── tsconfig.json
└── src/
    ├── extension.ts      # activation, watchers, refresh logic
    ├── gitInfo.ts        # git commands, remote URL parsing
    ├── sshInfo.ts        # ssh -G / ssh -T, identity file, GitHub user
    └── statusBar.ts      # status bar item + hover tooltip
```

## Requirements

- Node.js 18 or newer (`node -v`)
- VS Code 1.80 or newer
- Git (`git --version`)
- OpenSSH client (`ssh -V`), built into Windows 10/11, macOS and Linux

## Setup

1. **Unzip** the project and open a terminal in the folder:
   ```
   cd path/to/git-identity-guard
   code .
   ```
2. **Install dependencies** (in the VS Code terminal, Ctrl+`):
   ```
   npm install
   ```
3. **Compile**:
   ```
   npm run compile
   ```
   This creates the `out/` folder. Use `npm run watch` to recompile on save.
4. **Run**: press **F5** (choose "Run Extension" if asked). An "Extension Development Host" window opens.
5. **Open a Git repository** that has a remote in that second window (File → Open Folder). The status bar item appears at the bottom left.

## Install permanently (optional)

```
npm install -g @vscode/vsce
vsce package --allow-missing-repository
```

Then in VS Code: Extensions → `…` menu → **Install from VSIX…** and select the generated `.vsix` file. If `vsce` warns about a missing README or license, answer `y` to continue.

## SSH setup for the GitHub username

The GitHub username and key name only appear for **SSH remotes**:

- `git@github.com:owner/repo.git`
- `git@github-work:owner/repo.git` (host alias)
- `ssh://git@github.com/owner/repo.git`

For HTTPS remotes the item shows `https` and skips the SSH check.

Test the connection manually:

```
ssh -T -o BatchMode=yes git@github.com
```

Expected output: `Hi <username>! You've successfully authenticated, but GitHub does not provide shell access.`

If your key has a passphrase, load it first so `BatchMode` can use it:

```
ssh-add ~/.ssh/your_key
```

### Multiple GitHub accounts

Add one host alias per account in `~/.ssh/config`:

```
Host github-personal
  HostName github.com
  User git
  IdentityFile ~/.ssh/id_ed25519_personal
  IdentitiesOnly yes

Host github-work
  HostName github.com
  User git
  IdentityFile ~/.ssh/id_ed25519_work
  IdentitiesOnly yes
```

Point each repo at its alias:

```
git remote set-url origin git@github-work:owner/repo.git
```

Set a per-repo identity:

```
git config --local user.name "Your Name"
git config --local user.email "you@example.com"
```

The extension then shows the work key, the work GitHub username and the local Git identity for that repo.

## How it works

1. `git rev-parse --is-inside-work-tree` checks the folder is a repo. If not, the item is hidden.
2. `git config --local --get` (falling back to `--global`) reads `user.name`, `user.email` and `remote.origin.url`.
3. `git rev-parse --abbrev-ref HEAD` reads the branch (falls back to `git symbolic-ref --short HEAD` in a repo with no commits).
4. The remote URL is parsed into protocol, host, user and `owner/repo`.
5. For SSH remotes, `ssh -G <host>` lists `identityfile` entries. The first one that exists on disk is used.
6. `ssh -T -o BatchMode=yes -o ConnectTimeout=5 <user>@<host>` returns the greeting on stderr. The username is read from `Hi <username>!`.

The local data is shown first, then the SSH data is added once it returns.

## Troubleshooting

| Problem | Fix |
|---|---|
| Status bar item is missing | The folder isn't a Git repo, or `git` isn't on your PATH. |
| Shows `no-remote` | The repo has no `origin` remote. |
| GitHub user shows `unauthenticated` | Run the `ssh -T` command above and read the message. Common causes: no network, wrong key, or a passphrase-protected key not loaded in ssh-agent. The hover tooltip also shows the first error line. |
| Shows `https` only | The remote is HTTPS. Switch to an SSH remote to see the GitHub user and key. |
| Code changes don't appear | Run `npm run compile`, then Ctrl+Shift+F5 in the test window. |
| `npm install` fails with a symlink error | Copy the project to a normal local drive (not a network or restricted mount) and retry. |

## Commands

| Command | Description |
|---|---|
| `Git Identity Guard: Refresh` (`gitIdentityGuard.refresh`) | Force a refresh, ignoring the SSH cache. Also triggered by clicking the status bar item. |