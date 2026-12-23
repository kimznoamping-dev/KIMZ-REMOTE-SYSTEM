const express = require("express");
const http = require("http");
const WebSocket = require("ws");
const crypto = require("crypto");

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });
const PORT = process.env.PORT || 3000;

app.use(express.static("public"));
app.get("/health", (_, res) => res.json({ ok: true, service: "KIMZ REMOTE SYSTEM" }));

const rooms = new Map(); // code -> { owner, viewer, approved, expires }
const clients = new Map(); // ws -> { role, code }

function send(ws, data) {
  if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(data));
}
function makeCode() {
  let code;
  do { code = String(crypto.randomInt(100000, 1000000)); } while (rooms.has(code));
  return code;
}
function removeClient(ws) {
  const info = clients.get(ws);
  if (!info) return;
  const room = rooms.get(info.code);
  if (room) {
    if (info.role === "owner") {
      send(room.viewer, { type: "ended", reason: "Pemilik menutup koneksi." });
      rooms.delete(info.code);
    } else if (info.role === "viewer") {
      room.viewer = null;
      room.approved = false;
      send(room.owner, { type: "peer-left" });
    }
  }
  clients.delete(ws);
}

wss.on("connection", ws => {
  ws.on("message", raw => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch { return send(ws, { type: "error", message: "Format pesan tidak valid." }); }

    if (msg.type === "create") {
      // One owner per socket; old room is cleaned first.
      removeClient(ws);
      const code = makeCode();
      const room = { owner: ws, viewer: null, approved: false, expires: Date.now() + 5 * 60 * 1000 };
      rooms.set(code, room);
      clients.set(ws, { role: "owner", code });
      send(ws, { type: "created", code, expiresIn: 300 });
      return;
    }

    if (msg.type === "join") {
      const code = String(msg.code || "").replace(/\D/g, "").slice(0, 6);
      const room = rooms.get(code);
      if (!room || Date.now() > room.expires) {
        if (room) rooms.delete(code);
        return send(ws, { type: "error", message: "Kode tidak ditemukan atau sudah kedaluwarsa." });
      }
      if (room.viewer) return send(ws, { type: "error", message: "Kode sedang digunakan." });
      room.viewer = ws;
      clients.set(ws, { role: "viewer", code });
      send(room.owner, { type: "approval-request" });
      send(ws, { type: "waiting", message: "Menunggu persetujuan pemilik perangkat." });
      return;
    }

    const info = clients.get(ws);
    if (!info) return send(ws, { type: "error", message: "Buat atau masukkan kode terlebih dahulu." });
    const room = rooms.get(info.code);
    if (!room) return send(ws, { type: "ended", reason: "Sesi sudah berakhir." });

    if (msg.type === "approve" && info.role === "owner") {
      room.approved = true;
      send(room.viewer, { type: "approved" });
      send(room.owner, { type: "approved" });
    } else if (msg.type === "reject" && info.role === "owner") {
      send(room.viewer, { type: "rejected" });
      room.viewer = null;
      room.approved = false;
    } else if (msg.type === "signal" && room.approved) {
      const target = info.role === "owner" ? room.viewer : room.owner;
      send(target, { type: "signal", data: msg.data });
    } else if (msg.type === "leave") {
      removeClient(ws);
      send(ws, { type: "ended", reason: "Koneksi diputus." });
    }
  });

  ws.on("close", () => removeClient(ws));
  ws.on("error", () => removeClient(ws));
});

setInterval(() => {
  for (const [code, room] of rooms) {
    if (Date.now() > room.expires && !room.approved) {
      send(room.owner, { type: "ended", reason: "Kode kedaluwarsa." });
      send(room.viewer, { type: "ended", reason: "Kode kedaluwarsa." });
      rooms.delete(code);
    }
  }
}, 15000).unref();

server.listen(PORT, () => console.log(`KIMZ REMOTE SYSTEM running on ${PORT}`));
