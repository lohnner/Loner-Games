(() => {
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    const scriptUrl = document.currentScript?.src;
    if (scriptUrl) {
      const siteRoot = new URL("../", scriptUrl);
      navigator.serviceWorker.register(new URL("sw.js", siteRoot), {
        scope: siteRoot.pathname,
        updateViaCache: "none"
      }).then((registration) => registration.update()).catch((error) => {
        console.warn("Não foi possível ativar a atualização automática do site:", error);
      });
    }
  }

  const key = "lonerGamesHeaderAccount";
  const read = () => {
    try { return JSON.parse(localStorage.getItem(key) || "null"); }
    catch { return null; }
  };
  const ensureProgressElements = () => {
    const userBox = document.querySelector("#conta-logada");
    const nick = document.querySelector("#nick-usuario");
    if (!userBox || !nick) return null;

    let details = userBox.querySelector(".account-details");
    if (!details) {
      details = document.createElement("div");
      details.className = "account-details";
      userBox.insertBefore(details, nick);
      details.append(nick);
    }

    let level = userBox.querySelector("#header-level");
    if (!level) {
      level = document.createElement("span");
      level.id = "header-level";
      level.className = "account-xp-label";
      details.append(level);
    }

    let track = userBox.querySelector("#header-xp-track");
    if (!track) {
      track = document.createElement("div");
      track.id = "header-xp-track";
      track.className = "account-xp-track";
      track.setAttribute("role", "progressbar");
      track.setAttribute("aria-label", "Progresso de XP para o próximo nível");
      track.setAttribute("aria-valuemin", "0");
      track.setAttribute("aria-valuemax", "100");
      track.setAttribute("aria-valuenow", "0");
      const fill = document.createElement("span");
      fill.id = "header-xp-fill";
      track.append(fill);
      details.append(track);
    }
    return { level, track, fill: userBox.querySelector("#header-xp-fill") };
  };
  const renderProgress = (value = 0) => {
    const elements = ensureProgressElements();
    if (!elements?.fill) return;
    const totalXp = Math.max(0, Math.floor(Number(value) || 0));
    const transitions = Math.max(0, Math.floor((-75 + Math.sqrt(5625 + 100 * totalXp)) / 50));
    const level = transitions + 1;
    const xpAtLevelStart = 25 * transitions * transitions + 75 * transitions;
    const xpIntoLevel = totalXp - xpAtLevelStart;
    const xpForNextLevel = 100 + 50 * transitions;
    const progress = Math.min(100, Math.floor((xpIntoLevel / xpForNextLevel) * 100));
    elements.level.textContent = `Nível ${level.toLocaleString("pt-BR")} · ${totalXp.toLocaleString("pt-BR")} XP`;
    elements.fill.style.width = `${progress}%`;
    elements.track.setAttribute("aria-valuenow", String(progress));
  };
  const save = (user, nick, xp) => {
    if (!user) return;
    const previous = read();
    const savedXp = xp === undefined
      ? (previous?.uid === user.uid ? Math.max(0, Number(previous.xp) || 0) : 0)
      : Math.max(0, Math.floor(Number(xp) || 0));
    const account = {
      uid: user.uid,
      nick: nick || (previous?.uid === user.uid ? previous.nick : "") || user.displayName || "Jogador",
      photoURL: user.photoURL || "",
      xp: savedXp
    };
    try { localStorage.setItem(key, JSON.stringify(account)); } catch {}
    renderProgress(savedXp);
    return account;
  };
  const clear = () => { try { localStorage.removeItem(key); } catch {} };
  window.LonerHeaderCache = { read, save, clear, renderProgress };

  const account = read();
  const userBox = document.querySelector("#conta-logada");
  const loginButton = document.querySelector("#entrar-google");
  const nick = document.querySelector("#nick-usuario");
  const avatar = document.querySelector("#foto-usuario");
  ensureProgressElements();
  if (account && userBox && loginButton && nick && avatar) {
    nick.textContent = account.nick || "Jogador";
    if (account.photoURL) {
      avatar.src = account.photoURL;
      avatar.alt = `Foto de perfil de ${account.nick || "jogador"}`;
      avatar.hidden = false;
    }
    renderProgress(account.xp || 0);
    userBox.hidden = false;
    loginButton.hidden = true;
  }
})();
