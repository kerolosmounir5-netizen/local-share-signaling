import express from "express";
import http from "node:http";
import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { WebSocketServer, WebSocket } from "ws";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
const server = http.createServer(app);
const PORT = Number(process.env.PORT || 8080);
const ROOM_TTL_MS = 10 * 60 * 1000;
const rooms = new Map();

app.disable("x-powered-by");
app.use(express.static(path.join(__dirname, "public"), { extensions: ["html"] }));
app.get("/health", (_req, res) => res.json({ status: "ok", rooms: rooms.size, time: new Date().toISOString() }));

const wss = new WebSocketServer({ server, path: "/ws", maxPayload: 256 * 1024 });

const send = (ws, data) => {
  if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(data));
};

const newRoomId = () => crypto.randomBytes(18).toString("base64url");

function removeRoom(roomId, notice = null) {
  const room = rooms.get(roomId);
  if (!room) return;
  if (notice) {
    send(room.host, { type: notice });
    send(room.guest, { type: notice });
  }
  rooms.delete(roomId);
}

function relay(ws, message) {
  const room = rooms.get(ws.roomId);
  if (!room) return send(ws, { type: "error", message: "Room not found or expired" });
  const other = ws.role === "host" ? room.guest : room.host;
  if (!other) return send(ws, { type: "error", message: "The other device has not joined yet" });
  if (message.type === "offer" || message.type === "answer") {
    return send(other, { type: message.type, description: message.description });
  }
  if (message.type === "ice-candidate") {
    return send(other, { type: message.type, candidate: message.candidate });
  }
}

wss.on("connection", (ws) => {
  ws.isAlive = true;
  ws.roomId = null;
  ws.role = null;
  ws.on("pong", () => { ws.isAlive = true; });

  ws.on("message", (raw) => {
    let message;
    try { message = JSON.parse(raw.toString()); }
    catch { return send(ws, { type: "error", message: "Invalid JSON" }); }

    if (message.type === "create-room") {
      if (ws.roomId) return send(ws, { type: "error", message: "Socket already belongs to a room" });
      const roomId = newRoomId();
      rooms.set(roomId, { host: ws, guest: null, createdAt: Date.now() });
      ws.roomId = roomId;
      ws.role = "host";
      return send(ws, { type: "room-created", roomId });
    }

    if (message.type === "join-room") {
      const roomId = String(message.roomId || "").trim();
      const room = rooms.get(roomId);
      if (!room || Date.now() - room.createdAt > ROOM_TTL_MS) {
        removeRoom(roomId);
        return send(ws, { type: "error", message: "Room not found or expired" });
      }
      if (room.guest?.readyState === WebSocket.OPEN) {
        return send(ws, { type: "error", message: "A phone is already connected" });
      }
      room.guest = ws;
      ws.roomId = roomId;
      ws.role = "guest";
      send(ws, { type: "room-joined", roomId });
      return send(room.host, { type: "guest-ready" });
    }

    if (["offer", "answer", "ice-candidate"].includes(message.type)) return relay(ws, message);
    if (message.type === "close-room") return removeRoom(ws.roomId, "room-closed");
    send(ws, { type: "error", message: "Unsupported message type" });
  });

  ws.on("close", () => {
    const room = rooms.get(ws.roomId);
    if (!room) return;
    const other = ws.role === "host" ? room.guest : room.host;
    send(other, { type: "peer-disconnected" });
    rooms.delete(ws.roomId);
  });
});

setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.isAlive) { ws.terminate(); continue; }
    ws.isAlive = false;
    ws.ping();
  }
}, 30_000);

setInterval(() => {
  const now = Date.now();
  for (const [roomId, room] of rooms) {
    if (now - room.createdAt > ROOM_TTL_MS) removeRoom(roomId, "room-expired");
  }
}, 60_000);

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Local Share Pro listening on port ${PORT}`);
  console.log("WebSocket endpoint: /ws");
});
