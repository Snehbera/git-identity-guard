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
| **Git Identity Guard: Refresh** (`gitIdentityGuard.refresh`) | `Alt+V` | Force-refresh Git and SSH identity info (bypasses the 60s SSH cache) |

You can also click the status bar item directly to trigger a refresh.

---

## Requirements

- `git` available in `PATH`
- `ssh` available in `PATH` (for SSH key and GitHub account detection)
