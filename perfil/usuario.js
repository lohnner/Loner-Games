import { collection, doc, getDoc, getDocs, query, where } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";
import { db } from "./firebase.js?v=3";
import { gameCatalog } from "./game-catalog.js?v=1";

const $ = (selector) => document.querySelector(selector);
const status = $("#public-profile-status");
const content = $("#public-profile-content");

function levelProgress(value) {
  const xp = Math.max(0, Math.floor(Number(value) || 0));
  const completedLevels = Math.max(0, Math.floor((-75 + Math.sqrt(5625 + 100 * xp)) / 50));
  const xpAtLevelStart = 25 * completedLevels * completedLevels + 75 * completedLevels;
  const xpIntoLevel = xp - xpAtLevelStart;
  const xpForNextLevel = 100 + 50 * completedLevels;
  return { level: completedLevels + 1, current: xpIntoLevel, needed: xpForNextLevel, percent: Math.min(100, Math.floor(xpIntoLevel / xpForNextLevel * 100)) };
}

function makeImage(game, className) {
  const art = document.createElement("div");
  art.className = className;
  const image = document.createElement("img");
  image.src = game.image;
  image.alt = `Capa de ${game.title}`;
  image.loading = "lazy";
  art.append(image);
  return art;
}

function renderFavorites(favoriteIds) {
  const container = $("#public-favorite-games");
  const favorites = [...new Set(Array.isArray(favoriteIds) ? favoriteIds : [])]
    .map((id) => gameCatalog.find((game) => game.id === id))
    .filter(Boolean)
    .slice(0, 3);
  container.replaceChildren();
  $("#public-favorites-empty").hidden = favorites.length > 0;
  for (const game of favorites) {
    const card = document.createElement("article");
    card.className = "profile-favorite-card";
    const link = document.createElement("a");
    link.className = "profile-favorite-link";
    link.href = game.href;
    link.append(makeImage(game, "profile-favorite-art"));
    const copy = document.createElement("div");
    copy.className = "profile-favorite-copy";
    const title = document.createElement("h4");
    title.textContent = game.title;
    copy.append(title);
    link.append(copy);
    card.append(link);
    container.append(card);
  }
}

function renderRecentVotes(votes) {
  const container = $("#public-recent-games");
  const recent = votes.slice(0, 3);
  container.replaceChildren();
  $("#public-recent-empty").hidden = recent.length > 0;
  for (const vote of recent) {
    const game = gameCatalog.find((entry) => entry.id === vote.gameId);
    if (!game) continue;
    const card = document.createElement("article");
    card.className = "profile-recent-card";
    const link = document.createElement("a");
    link.className = "profile-recent-link";
    link.href = game.href;
    link.append(makeImage(game, "profile-recent-art"));
    const copy = document.createElement("div");
    copy.className = "profile-recent-copy";
    const title = document.createElement("h4");
    title.textContent = game.title;
    const label = document.createElement("p");
    label.className = "profile-vote-label";
    label.textContent = "SUA AVALIAÇÃO";
    const result = document.createElement("div");
    result.className = "profile-vote-result";
    const stars = document.createElement("span");
    stars.className = "profile-vote-stars";
    const wholeStars = Math.floor(vote.rating);
    stars.textContent = `${"★".repeat(wholeStars)}${vote.rating % 1 ? "½" : ""}${"☆".repeat(5 - Math.ceil(vote.rating))}`;
    stars.setAttribute("aria-label", `${vote.rating} de 5 estrelas`);
    const score = document.createElement("strong");
    score.textContent = `${vote.rating.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} / 5`;
    result.append(stars, score);
    copy.append(title, label, result);
    link.append(copy);
    card.append(link);
    container.append(card);
  }
}

async function loadPublicProfile() {
  const uid = new URLSearchParams(location.search).get("uid");
  if (!uid || uid.length > 128) {
    status.textContent = "Não foi possível identificar este perfil.";
    return;
  }
  try {
    const [profileSnapshot, voteSnapshot] = await Promise.all([
      getDoc(doc(db, "leaderboard", uid)),
      getDocs(query(collection(db, "gameVotes"), where("uid", "==", uid)))
    ]);
    if (!profileSnapshot.exists()) {
      status.textContent = "Este perfil ainda não está disponível no ranking.";
      return;
    }
    const profile = profileSnapshot.data();
    const nick = profile.nick || "Usuário";
    const xp = Math.max(0, Math.floor(Number(profile.xp) || 0));
    const progress = levelProgress(xp);
    $("#public-profile-nick").textContent = nick;
    const avatar = $("#public-profile-avatar");
    const initial = nick.trim().slice(0, 1).toLocaleUpperCase("pt-BR") || "?";
    avatar.textContent = initial;
    if (profile.photoURL) {
      const image = document.createElement("img");
      image.src = profile.photoURL;
      image.alt = `Foto de perfil de ${nick}`;
      image.addEventListener("error", () => { image.remove(); avatar.textContent = initial; }, { once: true });
      avatar.replaceChildren(image);
    }
    $("#public-profile-level").textContent = `Nível ${progress.level.toLocaleString("pt-BR")}`;
    $("#public-profile-xp-total").textContent = `${xp.toLocaleString("pt-BR")} XP`;
    $("#public-profile-xp-fill").style.width = `${progress.percent}%`;
    $("#public-profile-xp-track").setAttribute("aria-valuenow", String(progress.percent));
    $("#public-profile-xp-label").textContent = `${progress.current.toLocaleString("pt-BR")} de ${progress.needed.toLocaleString("pt-BR")} XP para o próximo nível`;
    renderFavorites(profile.favoriteGameIds);

    const votes = voteSnapshot.docs.map((voteDoc) => voteDoc.data())
      .filter((vote) => gameCatalog.some((game) => game.id === vote.gameId) && Number.isFinite(Number(vote.rating)) && Number(vote.rating) >= 0.5 && Number(vote.rating) <= 5 && Number.isInteger(Number(vote.rating) * 2))
      .map((vote) => ({ ...vote, rating: Number(vote.rating), sortTime: typeof vote.updatedAt?.toMillis === "function" ? vote.updatedAt.toMillis() : 0 }))
      .sort((a, b) => b.sortTime - a.sortTime);
    renderRecentVotes(votes);
    status.textContent = "";
    status.hidden = true;
    content.hidden = false;
  } catch (error) {
    console.error("Não foi possível carregar o perfil público:", error);
    status.textContent = "Não foi possível carregar este perfil. Confira as regras do Firestore.";
  }
}

void loadPublicProfile();
