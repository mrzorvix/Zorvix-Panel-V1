# Zorvix Panel — Changelog

## v1.0.0
- Rebranded entire application, scripts, documentation, and configs to **Zorvix Panel**.
- Applied matte carbon-black & purple theme with authentic Minecraft shader backgrounds and colored engine icons (`EngineIcon`).
- Removed built-in local node; implemented unlimited multi-VPS remote node registration with 1-click `node.sh` connect command and live heartbeat telemetry.
- Removed Google & Firebase Authentication, Cinematic Login Intro, Quick Wallpaper Presets, and Runtime Engine switcher UI (locked to Docker internally).
- Enforced strict Owner/Admin provisioning via `install.sh` / `scripts/createuser.ts` (email, username, password). Removed dev auto-admin login bypass.
- Added admin-only server creation, owner assignment/transfer by username or email, and inline power controls in **All Instances**.
- Fixed remote node Docker ping check and `nodeId` forwarding during server creation.
- Rewrote `install.sh`, `public/install.sh`, `update.sh`, and `uninstall.sh` for clean Ubuntu deployments.
