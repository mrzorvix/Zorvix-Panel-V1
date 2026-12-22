# Zorvix Panel — System Architecture & Works Documentation

## 1. Overview & Architecture

Zorvix Panel is a high-performance Game Server Management Panel designed for Minecraft and app servers across one or more Ubuntu VPS nodes.

### Architectural Layers
- **Frontend**: React 19 with TypeScript, Tailwind CSS, Lucide icons, Socket.IO client, and Axios.
- **Backend API**: Express.js server providing RESTful endpoints (`/api/servers`, `/api/system`, `/api/auth`, `/api/nodes`, `/api/admin/api-keys`).
- **Real-time Engine**: Socket.IO server broadcasting server stats (CPU, RAM, disk, online players, console streams) and settings updates.
- **SFTP Subsystem**: Built-in SSH2/SFTP server listening on port 6868 for direct server file access.
- **Data Persistence**: JSON document store in `.data/` (`servers.json`, `users.json`, `settings.json`, `nodes.json`).
- **Runtime Engine**: Docker container runtime on connected remote VPS nodes (`zorvix-node`).

---

## 2. Port Usage

| Port | Service | Environment |
|------|---------|-------------|
| **6767** | Main Production Panel | Production (VPS) |
| **3000** | Developer Panel | Development |
| **6768** | Remote Node Agent | VPS Node (`zorvix-node`) |
| **6868** | Internal SFTP Service | Both |
| **25565+** | Game Server Allocations | Connected VPS Nodes |

---

## 3. Role Hierarchy & Authorization

$$\text{OWNER} > \text{ADMIN} > \text{USER}$$

- **Owner/Admin**: Only created via `install.sh` / `npm run createuser`. Can manage all nodes, all servers, create servers, transfer ownership (by username/email), and manage users/settings.
- **User**: Standard role assigned on registration. Can only view and manage servers assigned to them.

---

## 4. Installation & Owner Provisioning

### Initial VPS Installation
```bash
curl -fsSL https://raw.githubusercontent.com/mrzorvixofficial-bit/Zorvix-Panel-V1/main/install.sh | sudo bash
```

### Owner Account Provisioning
```bash
npm run createuser
```
Or via environment variables:
```bash
ZORVIX_OWNER_EMAIL="admin@example.com" ZORVIX_OWNER_USER="admin" ZORVIX_OWNER_PASS="YourSecurePassword123" npm run createuser
```
