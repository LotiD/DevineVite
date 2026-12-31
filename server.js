import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import { WebSocketServer } from "ws";
import {
  createGame,
  connectMimeur,
  claimTeamPhone,
  replaceMimeur,
  disconnectMimeur,
  prepareTurn,
  mimeurReady,
  markFound,
  passWord,
  pauseGame,
  resumeGame,
  tick,
  adjustRankPoints,
  finishTurnAndContinue,
} from "./src/game.js";
import { publicView, hostView, mimeurView, waitingView } from "./src/views.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rooms = new Map();

export function assertJoinCode(roomMap, code) {
  const normalized = String(code ?? "").trim().toUpperCase();
  if (!normalized) throw new Error("Code requis");
  if (!roomMap.has(normalized)) throw new Error("Partie introuvable");
  return normalized;
}

export function canJoinHost(room, token) {
  return Boolean(room?.hostToken) && token === room.hostToken;
}

function viewFor(client, game) {
  if (client.role === "host") return hostView(game);
  if (client.role === "play") {
    const team = game.teams.find((item) => item.phoneId === client.clientId);
    if (team) return mimeurView(game, client.clientId);
    return waitingView(game);
  }
  return publicView(game);
}

function send(ws, payload) {
  if (ws.readyState === 1) ws.send(JSON.stringify(payload));
}

function broadcast(room) {
  for (const client of room.clients) {
    send(client.ws, { type: "state", role: client.role, state: viewFor(client, room.game) });
  }
}

function attachTick(room) {
  if (room.timer) return;
  room.timer = setInterval(() => {
    if (room.game.phase === "playing") {
      tick(room.game, Date.now());
      broadcast(room);
    }
  }, 200);
}

export function createServer() {
  const app = express();
  app.use(express.static(path.join(__dirname, "public")));
  app.get("/host", (_req, res) => res.sendFile(path.join(__dirname, "public", "host.html")));
  app.get("/tv", (_req, res) => res.sendFile(path.join(__dirname, "public", "tv.html")));
  app.get("/play", (_req, res) => res.sendFile(path.join(__dirname, "public", "play.html")));

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server });

  wss.on("connection", (ws) => {
    const client = { ws, role: null, code: null, clientId: null };

    ws.on("message", (raw) => {
      let message;
      try {
        message = JSON.parse(String(raw));
      } catch {
        send(ws, { type: "error", message: "Message invalide" });
        return;
      }

      try {
        if (message.type === "create") {
          const game = createGame({
            teamCount: Number(message.teamCount) || 4,
            wordsPerTeam: Number(message.wordsPerTeam) || 15,
            turnSeconds: Number(message.turnSeconds) || 60,
          });
          const room = { game, hostToken: game.hostToken, clients: new Set(), timer: null };
          rooms.set(game.code, room);
          client.role = "host";
          client.code = game.code;
          client.clientId = message.clientId ?? "host";
          room.clients.add(client);
          attachTick(room);
          send(ws, { type: "created", code: game.code, hostToken: game.hostToken });
          broadcast(room);
          return;
        }

        if (message.type === "join") {
          const code = assertJoinCode(rooms, message.code);
          const room = rooms.get(code);
          if (message.role === "host" && !canJoinHost(room, message.hostToken)) {
            throw new Error("Accès animateur refusé");
          }
          client.role = message.role === "play" ? "play" : message.role === "host" ? "host" : "tv";
          client.code = code;
          client.clientId = message.clientId ?? `${client.role}-${Date.now()}`;
          room.clients.add(client);
          if (client.role === "play") connectMimeur(room.game, client.clientId);
          broadcast(room);
          return;
        }

        if (message.type === "claimTeam") {
          const room = rooms.get(client.code);
          if (!room || client.role !== "play") throw new Error("Action impossible");
          claimTeamPhone(room.game, client.clientId, message.teamId);
          broadcast(room);
          return;
        }

        const room = rooms.get(client.code);
        if (!room) throw new Error("Partie introuvable");
        const game = room.game;
        const now = Date.now();

        if (message.type === "prepareTurn" && client.role === "host") prepareTurn(game);
        if (message.type === "ready" && client.role === "play" && client.clientId === game.mimeurId) {
          mimeurReady(game, now);
        }
        if (message.type === "found" && client.role === "play" && client.clientId === game.mimeurId) {
          markFound(game, now);
        }
        if (message.type === "pass" && client.role === "play" && client.clientId === game.mimeurId) {
          passWord(game);
        }
        if (message.type === "pause" && client.role === "host") pauseGame(game, now);
        if (message.type === "resume" && client.role === "host") resumeGame(game, now);
        if (message.type === "finishTurn" && client.role === "host") finishTurnAndContinue(game);
        if (message.type === "adjust" && client.role === "host") {
          adjustRankPoints(game, message.teamId, Number(message.delta) || 0);
        }
        if (message.type === "replaceMimeur" && client.role === "host") {
          replaceMimeur(game, message.teamId);
        }

        broadcast(room);
      } catch (error) {
        send(ws, { type: "error", message: error.message });
      }
    });

    ws.on("close", () => {
      const room = rooms.get(client.code);
      if (!room) return;
      room.clients.delete(client);
      if (client.role === "play") disconnectMimeur(room.game, client.clientId, Date.now());
      broadcast(room);
    });
  });

  return server;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const port = Number(process.env.PORT) || 3000;
  createServer().listen(port, "0.0.0.0", () => {
    console.log(`DevineVite prêt sur http://localhost:${port}`);
  });
}
