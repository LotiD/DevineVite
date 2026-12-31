const page = document.body.className;
const errorEl = document.getElementById("error");

function clientId() {
  const key = "devinevite-client";
  let id = localStorage.getItem(key);
  if (!id) {
    id = `${page}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(key, id);
  }
  return id;
}

function showError(message) {
  if (!errorEl) return;
  errorEl.hidden = !message;
  errorEl.textContent = message || "";
}

function connect(onOpen) {
  const protocol = location.protocol === "https:" ? "wss" : "ws";
  const ws = new WebSocket(`${protocol}://${location.host}`);
  ws.addEventListener("open", () => onOpen(ws));
  ws.addEventListener("close", () => {
    setTimeout(() => connect(onOpen), 800);
  });
  ws.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (message.type === "error") showError(message.message);
    if (message.type === "created") {
      sessionStorage.setItem("devinevite-code", message.code);
      sessionStorage.setItem("devinevite-host-token", message.hostToken);
      location.href = `/host?code=${message.code}`;
    }
    if (message.type === "state") render(message.state, ws);
  });
  return ws;
}

function send(ws, payload) {
  ws.send(JSON.stringify(payload));
}

function renderScores(state, host, ws) {
  const root = document.getElementById("scores");
  if (!root) return;
  root.innerHTML = state.teams.map((team) => `
    <article class="score">
      <span>${team.name}</span>
      <strong>${team.rankPoints} pts</strong>
      <span>${team.foundThisRound} mots</span>
      <span class="phone-flag">${team.phoneConnected ? "Téléphone connecté" : "Téléphone manquant"}</span>
      ${host ? `<div class="adjust">
        <button type="button" data-adjust="${team.id}" data-delta="-1">−</button>
        <button type="button" data-adjust="${team.id}" data-delta="1">+</button>
      </div>` : ""}
    </article>
  `).join("");
  if (host) {
    root.querySelectorAll("[data-adjust]").forEach((button) => {
      button.addEventListener("click", () => {
        send(ws, { type: "adjust", teamId: button.dataset.adjust, delta: Number(button.dataset.delta) });
      });
    });
  }
}

function renderLog(state) {
  const root = document.getElementById("log");
  if (!root) return;
  root.innerHTML = (state.log || []).map((line) => `<li>${line}</li>`).join("");
}

function render(state, ws) {
  const set = (id, value) => {
    const el = document.getElementById(id);
    if (el) el.textContent = value ?? "";
  };
  set("code", state.code);
  set("roundTitle", state.roundTitle);
  set("teamName", state.currentTeamName);
  set("timer", Math.ceil((state.remainingMs || 0) / 1000));
  set("subtheme", state.currentSubtheme ? `(${state.currentSubtheme})` : "");
  renderScores(state, page === "host", ws);
  renderLog(state);

  if (page === "host") {
    set("word", state.currentWord ? `Mot (hors vue des joueurs) : ${state.currentWord}` : "");
    set("mimeur", state.mimeurConnected
      ? `Téléphone ${state.currentTeamName} : connecté`
      : `Téléphone ${state.currentTeamName} : en attente`);
    set("status", labelPhase(state));
    document.getElementById("prepareBtn").disabled = !state.canPrepareTurn;
    document.getElementById("pauseBtn").disabled = !state.canPause;
    document.getElementById("resumeBtn").disabled = !state.canResume;
    document.getElementById("finishBtn").disabled = !state.canFinishTurn;
    document.getElementById("replaceBtn").disabled = false;
    const tv = document.getElementById("tvLink");
    if (tv) tv.href = `/tv?code=${state.code}`;
  }

  if (page === "play") {
    const word = document.getElementById("word");
    const pick = document.getElementById("teamPick");
    const claimed = Boolean(state.teamId);
    if (pick) {
      pick.hidden = claimed;
      pick.innerHTML = claimed ? "" : state.teams.map((team) => `
        <button type="button" data-team="${team.id}" ${team.phoneConnected ? "disabled" : ""}>
          ${team.name}${team.phoneConnected ? " · déjà pris" : ""}
        </button>
      `).join("");
      pick.querySelectorAll("[data-team]").forEach((button) => {
        button.addEventListener("click", () => send(ws, { type: "claimTeam", teamId: button.dataset.team }));
      });
    }
    if (!claimed) word.textContent = "Choisis ton équipe";
    else if (state.waiting) word.textContent = "En attente de votre tour";
    else if (state.phase === "ready") word.textContent = "C'est parti quand tu es prêt";
    else if (state.currentWord) word.textContent = state.currentWord;
    else word.textContent = "En attente…";
    document.getElementById("readyBtn").hidden = !state.canReady;
    document.getElementById("foundBtn").disabled = !state.canPlay;
    document.getElementById("passBtn").disabled = !state.canPlay;
    document.getElementById("foundBtn").hidden = !claimed;
    document.getElementById("passBtn").hidden = !claimed;
    set("status", claimed
      ? `${state.teamName} · ${labelPhase(state)}`
      : "Choisis ton équipe");
  }

  if (state.phase === "turnEnd") {
    const team = state.teams.find((item) => item.id === state.currentTeamId);
    set("status", `${team?.name ?? ""} : ${team?.foundThisRound ?? 0} mots, ${Math.round((team?.timeUsedMs ?? 0) / 1000)} s`);
  }
  if (state.phase === "roundEnd" && state.lastRoundRanking) {
    const lines = state.lastRoundRanking.map((row) => {
      const team = state.teams.find((item) => item.id === row.teamId);
      return `${team?.name ?? row.teamId} +${row.points}`;
    });
    set("status", `Fin de manche : ${lines.join(" · ")}`);
  }
  if (state.phase === "gameEnd" && state.standings) {
    const best = Math.max(...state.standings.map((item) => item.rankPoints));
    const winners = state.standings.filter((row) => row.rankPoints === best);
    const names = winners.map((row) => state.teams.find((team) => team.id === row.teamId)?.name).filter(Boolean).join(" et ");
    set("status", winners.length > 1 ? `Victoire partagée : ${names}` : `Victoire : ${names}`);
  }
}

function labelPhase(state) {
  if (state.phase === "paused") return "Pause";
  if (state.phase === "playing") return "En cours";
  if (state.phase === "ready") return "Le mimeur se prépare";
  if (state.phase === "turnEnd") return "Fin du tour";
  if (state.phase === "roundEnd") return "Fin de manche";
  if (state.phase === "gameEnd") return "Fin de partie";
  return "En attente";
}

if (page === "home") {
  document.getElementById("createBtn").addEventListener("click", () => {
    connect((ws) => {
      send(ws, {
        type: "create",
        clientId: clientId(),
        teamCount: Number(document.getElementById("teamCount").value),
        wordsPerTeam: Number(document.getElementById("wordsPerTeam").value),
        turnSeconds: Number(document.getElementById("turnSeconds").value),
      });
    });
  });
  const saveCode = () => {
    const code = document.getElementById("joinCode").value.trim().toUpperCase();
    sessionStorage.setItem("devinevite-code", code);
    document.getElementById("joinTv").href = `/tv?code=${code}`;
    document.getElementById("joinPlay").href = `/play?code=${code}`;
  };
  document.getElementById("joinCode").addEventListener("input", saveCode);
}

if (page === "host") {
  const params = new URLSearchParams(location.search);
  const code = params.get("code") || sessionStorage.getItem("devinevite-code");
  connect((ws) => {
    const hostToken = sessionStorage.getItem("devinevite-host-token");
    if (code) send(ws, { type: "join", role: "host", code, clientId: clientId(), hostToken });
    document.getElementById("prepareBtn").onclick = () => send(ws, { type: "prepareTurn" });
    document.getElementById("pauseBtn").onclick = () => send(ws, { type: "pause" });
    document.getElementById("resumeBtn").onclick = () => send(ws, { type: "resume" });
    document.getElementById("finishBtn").onclick = () => send(ws, { type: "finishTurn" });
    document.getElementById("replaceBtn").onclick = () => {
      send(ws, { type: "replaceMimeur" });
      showError("Le téléphone de l'équipe en cours a été libéré.");
    };
  });
}

if (page === "tv" || page === "play") {
  const params = new URLSearchParams(location.search);
  const code = params.get("code") || sessionStorage.getItem("devinevite-code");
  if (!code) showError("Code requis");
  else {
    connect((ws) => {
      send(ws, { type: "join", role: page === "play" ? "play" : "tv", code, clientId: clientId() });
      if (page === "play") {
        document.getElementById("readyBtn").onclick = () => send(ws, { type: "ready" });
        document.getElementById("foundBtn").onclick = () => send(ws, { type: "found" });
        document.getElementById("passBtn").onclick = () => send(ws, { type: "pass" });
      }
    });
  }
}
