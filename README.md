# Zorvix Panel v1

A modern Minecraft & app server management panel built for multi-VPS Docker deployments.

**Repository:** https://github.com/mrzorvixofficial-bit/Zorvix-Panel-V1

## 1-Click Panel Installation (Ubuntu VPS)

Run this on a fresh Ubuntu 20.04 / 22.04 / 24.04 VPS (as root / sudo):

```bash
curl -fsSL https://raw.githubusercontent.com/mrzorvixofficial-bit/Zorvix-Panel-V1/main/install.sh -o /tmp/zorvix-install.sh && sudo bash /tmp/zorvix-install.sh
```

Inside **GitHub Codespaces** (already inside the repo folder):

```bash
bash install.sh
```

Port **`6767`** is pre-configured in `.devcontainer/devcontainer.json` so Codespaces automatically forwards it.

During installation, the script will prompt one-by-one in your console for:
- **Wanna install panel? (yes/no)**
- **Admin Email**
- **Admin Username**
- **Admin Password** (with confirm)
- **Panel Port** (default: `6767`)
- **Domain** (optional, e.g. `panel.yourdomain.com` — leave blank for localhost / VPS IP; on Ubuntu VPS this auto-sets Nginx + free SSL)

> Only the account created during installation gets **Owner / Admin** privileges. Registered users always receive the standard `user` role.

## 1-Click Node Installation (Multi-VPS)

Zorvix Panel does not use a built-in local node. You can connect unlimited separate Ubuntu VPS nodes:

1. Sign in to Zorvix Panel as Owner/Admin.
2. Open **Nodes** and click **Create Node**.
3. Run the generated command on your target Ubuntu VPS:

```bash
curl -fsSL https://raw.githubusercontent.com/mrzorvixofficial-bit/Zorvix-Panel-V1/main/public/node.sh -o /tmp/zorvix-node.sh && sudo bash /tmp/zorvix-node.sh --panel "<PANEL_URL>" --id "<NODE_ID>" --token "<NODE_TOKEN>" --port 6768
```

Once the node turns **Online** in the panel, you can create and assign Docker-based Minecraft or Node.js/Python servers on it.

## Features

- Live server console, file manager, SFTP access, backups, mods, plugins, and player management
- Multi-VPS node clustering with live CPU, RAM, and Disk telemetry
- Admin-only server creation with user assignment/transfer (by dropdown, username, or email)
- **All Instances** admin view with inline Start/Stop/Restart, Suspend, Resources, Transfer, and Delete
- Docker container runtime

## Manual Setup

1. Clone the repository:
   ```bash
   git clone https://github.com/mrzorvixofficial-bit/Zorvix-Panel-V1.git
   cd Zorvix-Panel-V1
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create the Owner/Admin account:
   ```bash
   npm run createuser
   ```

4. Build and start:
   ```bash
   npm run build
   npm run start
   ```

## Updating & Uninstalling

- **Update:** `sudo bash update.sh`
- **Uninstall:** `sudo bash uninstall.sh`

## Development

```bash
npm run dev
```
