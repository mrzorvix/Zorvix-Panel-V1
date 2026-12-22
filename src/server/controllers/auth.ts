import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { readJSON, writeJSON } from "../services/db.js";

const JWT_SECRET = process.env.JWT_SECRET || "zorvix-panel-super-secret";

export const register = async (req: Request, res: Response) => {
  const settings = (await readJSON("settings.json")) || {};
  if (settings.enableRegistration === false) {
    res.status(403).json({ error: "User registration is currently disabled by administrator." });
    return;
  }

  const { username, email, password, confirmPassword } = req.body;

  if (!username || !password || !confirmPassword) {
    res.status(400).json({ error: "Username, password, and confirm password are required" });
    return;
  }

  const cleanUsername = String(username).trim();
  const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";

  if (cleanUsername.length < 3) {
    res.status(400).json({ error: "Username must be at least 3 characters" });
    return;
  }

  if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    res.status(400).json({ error: "Please enter a valid email address" });
    return;
  }

  if (String(password).length < 6) {
    res.status(400).json({ error: "Password must be at least 6 characters" });
    return;
  }

  if (password !== confirmPassword) {
    res.status(400).json({ error: "Passwords do not match" });
    return;
  }

  const users = (await readJSON("users.json")) || [];
  const existingUser = users.find(
    (u: any) =>
      (u.username && u.username.toLowerCase() === cleanUsername.toLowerCase()) ||
      (cleanEmail && u.email && u.email.toLowerCase() === cleanEmail)
  );

  if (existingUser) {
    res.status(400).json({ error: "Username or email is already taken" });
    return;
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  // Registered users are ALWAYS standard "user" role.
  // Admin/Owner account can only be created via install.sh / createuser.
  const newUser = {
    id: "user-" + Date.now() + "-" + Math.random().toString(36).substring(2, 7),
    username: cleanUsername,
    email: cleanEmail || undefined,
    password: hashedPassword,
    role: "user",
    passwordVersion: 0,
    createdAt: new Date().toISOString(),
  };

  users.push(newUser);
  await writeJSON("users.json", users);

  res.status(201).json({
    message: "User registered successfully",
    user: { id: newUser.id, username: newUser.username, email: newUser.email, role: newUser.role },
  });
};

export const login = async (req: Request, res: Response) => {
  const { username, email, password } = req.body;
  const identifier = String(username || email || "").trim().toLowerCase();

  if (!identifier || !password) {
    res.status(400).json({ error: "Username/email and password are required" });
    return;
  }

  const users = (await readJSON("users.json")) || [];
  const user = users.find(
    (u: any) =>
      (u.username && u.username.toLowerCase() === identifier) ||
      (u.email && u.email.toLowerCase() === identifier)
  );

  if (!user || !user.password) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  const role = user.role || "user";
  const token = jwt.sign(
    { id: user.id, username: user.username, email: user.email, role, passwordVersion: user.passwordVersion || 0 },
    JWT_SECRET,
    { expiresIn: "7d" }
  );

  res.json({
    token,
    user: { id: user.id, username: user.username, email: user.email || "", role },
  });
};

export const logout = (_req: Request, res: Response) => {
  res.json({ message: "Logged out" });
};

export const getMe = async (req: Request, res: Response) => {
  const reqUser = (req as any).user;
  if (reqUser && reqUser.id) {
    const users = (await readJSON("users.json")) || [];
    const dbUser = users.find((u: any) => u.id === reqUser.id);
    if (dbUser) {
      return res.json({
        user: {
          id: dbUser.id,
          username: dbUser.username,
          email: dbUser.email || "",
          role: dbUser.role || "user",
        },
      });
    }
  }
  res.json({ user: reqUser });
};

export const getUsers = async (req: Request, res: Response) => {
  const reqUser = (req as any).user;
  if (!reqUser || (reqUser.role !== "admin" && reqUser.role !== "owner")) {
    return res.status(403).json({ error: "Forbidden" });
  }
  const users = (await readJSON("users.json")) || [];
  res.json(
    users.map((u: any) => ({
      id: u.id,
      username: u.username,
      email: u.email || "",
      role: u.role || "user",
    }))
  );
};

export const changeUsername = async (req: Request, res: Response) => {
  const reqUser = (req as any).user;
  const { newUsername } = req.body;

  if (!newUsername || typeof newUsername !== "string" || newUsername.trim().length < 3) {
    return res.status(400).json({ error: "Username must be at least 3 characters long." });
  }

  const cleanUsername = newUsername.trim();
  const users = (await readJSON("users.json")) || [];
  const userIndex = users.findIndex((u: any) => u.id === reqUser.id);

  if (userIndex === -1) {
    return res.status(404).json({ error: "User not found" });
  }

  const existingUser = users.find(
    (u: any) => u.id !== reqUser.id && u.username && u.username.toLowerCase() === cleanUsername.toLowerCase()
  );
  if (existingUser) {
    return res.status(400).json({ error: `Username '${cleanUsername}' is already taken.` });
  }

  users[userIndex].username = cleanUsername;
  await writeJSON("users.json", users);

  res.json({ success: true, username: cleanUsername });
};

export const changePassword = async (req: Request, res: Response) => {
  const reqUser = (req as any).user;
  const { oldPassword, newPassword } = req.body;

  const users = (await readJSON("users.json")) || [];
  const userIndex = users.findIndex((u: any) => u.id === reqUser.id);

  if (userIndex === -1) {
    return res.status(404).json({ error: "User not found" });
  }

  if (!newPassword || String(newPassword).length < 8) {
    return res.status(400).json({ error: "New password must be at least 8 characters" });
  }

  const isMatch = await bcrypt.compare(oldPassword || "", users[userIndex].password || "");
  if (!isMatch) {
    return res.status(401).json({ error: "Incorrect old password" });
  }

  const hashedPassword = await bcrypt.hash(newPassword, 10);
  users[userIndex].password = hashedPassword;
  users[userIndex].passwordVersion = (users[userIndex].passwordVersion || 0) + 1;
  await writeJSON("users.json", users);

  res.json({ success: true });
};
