import { Router, Request, Response } from "express";
import crypto from "crypto";
import { v4 as uuidv4 } from "uuid";
import { readJSON, writeJSON } from "../services/db.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

const NODE_ONLINE_WINDOW_MS = 65_000;

function getPanelBaseUrl(req: Request): string {
  if (process.env.APP_URL) {
    return process.env.APP_URL.replace(/\/+$/, "");
  }
  const protoHeader = (req.headers["x-forwarded-proto"] as string) || req.protocol || "https";
  const proto = protoHeader.split(",")[0].trim();
  const host = (req.headers["x-forwarded-host"] as string) || req.get("host") || `localhost:${process.env.PORT || 3000}`;
  return `${proto}://${host.split(",")[0].trim()}`;
}

export function buildConnectCommand(panelUrl: string, nodeId: string, token: string, port: number): string {
  const safePanel = panelUrl.replace(/"/g, "");
  const safePort = Number.isFinite(port) && port > 0 && port <= 65535 ? port : 6768;
  return `curl -fsSL "${safePanel}/node.sh" | sudo bash -s -- --panel "${safePanel}" --id "${nodeId}" --token "${token}" --port ${safePort}`;
}

function safeTokenMatch(expected: string | undefined, provided: string | undefined): boolean {
  if (!expected || !provided) return false;
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(provided, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function extractBearer(req: Request): string | undefined {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) return undefined;
  return header.slice(7).trim();
}

export function computeNodeStatus(node: any): "online" | "pending" | "offline" {
  if (!node.connected && !node.lastSeen) return "pending";
  const last = node.lastSeen ? new Date(node.lastSeen).getTime() : 0;
  if (last > 0 && Date.now() - last <= NODE_ONLINE_WINDOW_MS) {
    return "online";
  }
  return "offline";
}

function sanitizeNode(node: any, isAdmin: boolean, panelUrl: string) {
  const status = computeNodeStatus(node);
  const base: any = {
    id: node.id,
    name: node.name,
    hostname: node.hostname || node.ip || "",
    ip: node.ip || node.hostname || "",
    port: Number(node.port || node.apiPort || 6768),
    location: node.location || "Default",
    memory: Number(node.memory || 0),
    disk: Number(node.disk || 0),
    connected: Boolean(node.connected),
    status,
    lastSeen: node.lastSeen || null,
    createdAt: node.createdAt || null,
    cpuUsage: Number(node.cpuUsage || 0),
    cores: Number(node.cores || 0),
    ramTotal: Number(node.ramTotal || 0),
    ramUsed: Number(node.ramUsed || 0),
    diskTotal: Number(node.diskTotal || 0),
    diskUsed: Number(node.diskUsed || 0),
    uptime: Number(node.uptime || 0),
    platform: node.platform || "",
    dockerAvailable: Boolean(node.dockerAvailable),
    serverCount: Number(node.serverCount || 0),
  };

  if (isAdmin && node.token) {
    base.connectCommand = buildConnectCommand(panelUrl, node.id, node.token, base.port);
  }
  return base;
}

// ---------------------------------------------------------------------------
// Public Agent Endpoints (authenticated strictly by per-node Bearer token)
// ---------------------------------------------------------------------------

router.post("/:id/register", async (req: Request, res: Response) => {
  try {
    const nodeId = String(req.params.id || "");
    const provided = extractBearer(req);
    const nodes: any[] = (await readJSON("nodes.json")) || [];
    const idx = nodes.findIndex((n) => n.id === nodeId);

    if (idx === -1) {
      return res.status(404).json({ error: "Node not found" });
    }
    if (!safeTokenMatch(nodes[idx].token, provided)) {
      return res.status(401).json({ error: "Invalid node token" });
    }

    const body = req.body || {};
    const remoteIp =
      (typeof body.ip === "string" && body.ip.trim()) ||
      ((req.headers["x-forwarded-for"] as string) || req.socket.remoteAddress || "").split(",")[0].trim();

    const ramTotalBytes = Number(body.ramTotal) || 0;
    const diskTotalBytes = Number(body.diskTotal) || 0;

    nodes[idx] = {
      ...nodes[idx],
      connected: true,
      status: "online",
      lastSeen: new Date().toISOString(),
      ip: remoteIp || nodes[idx].ip || "",
      hostname: typeof body.hostname === "string" ? body.hostname.slice(0, 128) : nodes[idx].hostname,
      platform: typeof body.platform === "string" ? body.platform.slice(0, 128) : nodes[idx].platform,
      port: Number(body.port) > 0 && Number(body.port) <= 65535 ? Number(body.port) : nodes[idx].port || 6768,
      cores: Number(body.cores) || 0,
      cpuUsage: Math.max(0, Math.min(100, Number(body.cpuUsage) || 0)),
      ramTotal: ramTotalBytes,
      ramUsed: Math.max(0, Number(body.ramUsed) || 0),
      diskTotal: diskTotalBytes,
      diskUsed: Math.max(0, Number(body.diskUsed) || 0),
      uptime: Math.max(0, Number(body.uptime) || 0),
      dockerAvailable: Boolean(body.dockerAvailable),
      memory: ramTotalBytes > 0 ? Math.round(ramTotalBytes / (1024 * 1024)) : nodes[idx].memory,
      disk: diskTotalBytes > 0 ? Math.round(diskTotalBytes / (1024 * 1024)) : nodes[idx].disk,
    };

    await writeJSON("nodes.json", nodes);
    res.json({ success: true, status: "online", nodeId });
  } catch (err) {
    console.error("[Nodes] register error:", err);
    res.status(500).json({ error: "Registration failed" });
  }
});

router.post("/:id/heartbeat", async (req: Request, res: Response) => {
  try {
    const nodeId = String(req.params.id || "");
    const provided = extractBearer(req);
    const nodes: any[] = (await readJSON("nodes.json")) || [];
    const idx = nodes.findIndex((n) => n.id === nodeId);

    if (idx === -1) {
      return res.status(404).json({ error: "Node not found" });
    }
    if (!safeTokenMatch(nodes[idx].token, provided)) {
      return res.status(401).json({ error: "Invalid node token" });
    }

    const body = req.body || {};
    const ramTotalBytes = Number(body.ramTotal) || nodes[idx].ramTotal || 0;
    const diskTotalBytes = Number(body.diskTotal) || nodes[idx].diskTotal || 0;

    nodes[idx] = {
      ...nodes[idx],
      connected: true,
      status: "online",
      lastSeen: new Date().toISOString(),
      cores: Number(body.cores) || nodes[idx].cores || 0,
      cpuUsage: Math.max(0, Math.min(100, Number(body.cpuUsage) || 0)),
      ramTotal: ramTotalBytes,
      ramUsed: Math.max(0, Number(body.ramUsed) || 0),
      diskTotal: diskTotalBytes,
      diskUsed: Math.max(0, Number(body.diskUsed) || 0),
      uptime: Math.max(0, Number(body.uptime) || 0),
      dockerAvailable: body.dockerAvailable !== undefined ? Boolean(body.dockerAvailable) : nodes[idx].dockerAvailable,
      memory: ramTotalBytes > 0 ? Math.round(ramTotalBytes / (1024 * 1024)) : nodes[idx].memory,
      disk: diskTotalBytes > 0 ? Math.round(diskTotalBytes / (1024 * 1024)) : nodes[idx].disk,
    };

    await writeJSON("nodes.json", nodes);
    res.json({ ok: true, status: "online" });
  } catch (err) {
    console.error("[Nodes] heartbeat error:", err);
    res.status(500).json({ error: "Heartbeat failed" });
  }
});

// ---------------------------------------------------------------------------
// Authenticated Panel Endpoints (User JWT required)
// ---------------------------------------------------------------------------

router.use(requireAuth);

router.get("/", async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const isAdmin = user?.role === "admin" || user?.role === "owner";
    const panelUrl = getPanelBaseUrl(req);

    const nodes: any[] = (await readJSON("nodes.json")) || [];
    const servers: any[] = (await readJSON("servers.json")) || [];

    const countByNode = new Map<string, number>();
    for (const s of servers) {
      if (s.nodeId) {
        countByNode.set(s.nodeId, (countByNode.get(s.nodeId) || 0) + 1);
      }
    }

    const result = nodes.map((n) =>
      sanitizeNode({ ...n, serverCount: countByNode.get(n.id) || 0 }, isAdmin, panelUrl)
    );

    res.json(result);
  } catch (err) {
    console.error("Error loading nodes:", err);
    res.status(500).json({ error: "Failed to load nodes" });
  }
});

router.post("/", async (req: Request, res: Response) => {
  const user = (req as any).user;
  if (!user || (user.role !== "admin" && user.role !== "owner")) {
    return res.status(403).json({ error: "Forbidden: Admin access required" });
  }

  try {
    const { name, hostname, ip, port, memory, disk, location } = req.body || {};
    const cleanName = typeof name === "string" ? name.trim() : "";
    if (!cleanName) {
      return res.status(400).json({ error: "Node name is required" });
    }

    const parsedPort = parseInt(String(port || 6768), 10);
    const safePort = Number.isFinite(parsedPort) && parsedPort > 0 && parsedPort <= 65535 ? parsedPort : 6768;
    const parsedMemory = Math.max(512, parseInt(String(memory || 8192), 10) || 8192);
    const parsedDisk = Math.max(1024, parseInt(String(disk || 50000), 10) || 50000);

    const nodeId = uuidv4();
    const token = `zvx_node_${crypto.randomBytes(24).toString("hex")}`;
    const panelUrl = getPanelBaseUrl(req);

    const newNode = {
      id: nodeId,
      name: cleanName.slice(0, 64),
      hostname: typeof hostname === "string" ? hostname.trim().slice(0, 128) : "",
      ip: typeof ip === "string" ? ip.trim().slice(0, 64) : (typeof hostname === "string" ? hostname.trim().slice(0, 64) : ""),
      port: safePort,
      memory: parsedMemory,
      disk: parsedDisk,
      location: typeof location === "string" && location.trim() ? location.trim().slice(0, 64) : "Default",
      token,
      connected: false,
      status: "pending",
      lastSeen: null,
      createdAt: new Date().toISOString(),
    };

    const nodes: any[] = (await readJSON("nodes.json")) || [];
    nodes.push(newNode);
    await writeJSON("nodes.json", nodes);

    const connectCommand = buildConnectCommand(panelUrl, nodeId, token, safePort);

    res.status(201).json({
      success: true,
      node: sanitizeNode(newNode, true, panelUrl),
      connectCommand,
      scriptUrl: `${panelUrl}/node.sh`,
    });
  } catch (err) {
    console.error("Error creating node:", err);
    res.status(500).json({ error: "Failed to create node" });
  }
});

router.get("/:id/connect-command", async (req: Request, res: Response) => {
  const user = (req as any).user;
  if (!user || (user.role !== "admin" && user.role !== "owner")) {
    return res.status(403).json({ error: "Forbidden: Admin access required" });
  }

  try {
    const nodes: any[] = (await readJSON("nodes.json")) || [];
    const node = nodes.find((n) => n.id === req.params.id);
    if (!node) {
      return res.status(404).json({ error: "Node not found" });
    }
    const panelUrl = getPanelBaseUrl(req);
    const connectCommand = buildConnectCommand(panelUrl, node.id, node.token, Number(node.port || 6768));
    res.json({
      nodeId: node.id,
      name: node.name,
      port: Number(node.port || 6768),
      scriptUrl: `${panelUrl}/node.sh`,
      connectCommand,
      status: computeNodeStatus(node),
    });
  } catch (err) {
    console.error("Error getting connect command:", err);
    res.status(500).json({ error: "Failed to build connect command" });
  }
});

router.delete("/:id", async (req: Request, res: Response) => {
  const user = (req as any).user;
  if (!user || (user.role !== "admin" && user.role !== "owner")) {
    return res.status(403).json({ error: "Forbidden: Admin access required" });
  }

  try {
    const nodes: any[] = (await readJSON("nodes.json")) || [];
    const idx = nodes.findIndex((n) => n.id === req.params.id);
    if (idx === -1) {
      return res.status(404).json({ error: "Node not found" });
    }

    const servers: any[] = (await readJSON("servers.json")) || [];
    const attached = servers.filter((s) => s.nodeId === req.params.id);
    if (attached.length > 0 && req.query.force !== "true") {
      return res.status(400).json({
        error: `Cannot delete node while ${attached.length} server(s) are assigned to it. Remove those servers first.`,
      });
    }

    nodes.splice(idx, 1);
    await writeJSON("nodes.json", nodes);
    res.json({ success: true });
  } catch (err) {
    console.error("Error deleting node:", err);
    res.status(500).json({ error: "Failed to delete node" });
  }
});

router.get("/:id/health", async (req: Request, res: Response) => {
  const nodes: any[] = (await readJSON("nodes.json")) || [];
  const node = nodes.find((n) => n.id === req.params.id);
  if (!node) {
    return res.status(404).json({ status: "not_found", message: "Node not found" });
  }
  const status = computeNodeStatus(node);
  res.json({
    status,
    connected: Boolean(node.connected),
    lastSeen: node.lastSeen || null,
    message:
      status === "online"
        ? "Node online"
        : status === "pending"
        ? "Waiting for VPS connect command"
        : "Node offline",
  });
});

export default router;
