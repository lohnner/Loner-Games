import { GoogleAuthProvider, signInWithPopup, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";
import { collection, doc, getDoc, getDocs, query, setDoc, serverTimestamp, where } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";
import { auth, db } from "./firebase.js?v=3";
import { syncLeaderboardEntry } from "../ranking/leaderboard-data.js?v=2";
import { gameCatalog } from "./game-catalog.js?v=1";

const $ = (seletor) => document.querySelector(seletor);
const loginButton = $("#entrar-google");
const nickForm = $("#form-nick");
const nickInput = $("#nick");
const signedIn = $("#perfil-logado");
const status = $("#status");
const account = $("#conta-logada");
const accountStatus = $("#status-conta");
const accountNick = $("#nick-usuario");
const accountAvatar = $("#foto-usuario");
const title = $("#titulo");
const description = $("#descricao");
const profileCard = document.querySelector(".profile-card");
const favoriteSlots = $("#favorite-game-slots");
const favoritePicker = $("#favorite-picker");
const favoritePickerList = $("#favorite-picker-list");
const favoriteSearch = $("#favorite-search");
const favoritePickerEmpty = $("#favorite-picker-empty");

let currentProfileData = {};
let currentRecentVotes = [];
let activeFavoriteSlot = 0;
let savingFavorites = false;

function showStatus(message, success = false) {
  status.textContent = message;
  status.classList.toggle("success", success);
}

function renderAccount(user, nick = "", xp) {
  loginButton.hidden = Boolean(user);
  account.hidden = !user;
  accountStatus.textContent = "";
  if (!user) return;

  const cached = window.LonerHeaderCache?.read();
  accountNick.textContent = nick || (cached?.uid === user.uid ? cached.nick : "") || user.displayName || "Jogador";
  window.LonerHeaderCache?.save(user, accountNick.textContent, xp);
  accountAvatar.hidden = !user.photoURL;
  if (user.photoURL) {
    accountAvatar.src = user.photoURL;
    accountAvatar.alt = `Foto de perfil de ${user.displayName || "jogador"}`;
  }
}

let currentUser = null;

onAuthStateChanged(auth, async (user) => {
  currentUser = user;
  showStatus("");
  if (!user) {
    window.LonerHeaderCache?.clear();
    currentProfileData = {};
    currentRecentVotes = [];
    profileCard.classList.remove("profile-card--dashboard");
    renderAccount(null);
    signedIn.hidden = true;
    nickForm.hidden = true;
    title.textContent = "Entre no jogo";
    description.textContent = "Use sua conta Google para acessar seu perfil.";
    return;
  }

  renderAccount(user);
  title.textContent = "Quase lá!";
  description.textContent = "Estamos carregando seu perfil.";
  try {
    const userRef = doc(db, "users", user.uid);
    const userSnapshot = await getDoc(userRef);
    if (userSnapshot.exists() && userSnapshot.data().nick) {
      currentProfileData = userSnapshot.data();
      const nick = currentProfileData.nick;
      currentRecentVotes = await loadVotedGames(user.uid, currentProfileData);
      if (currentUser?.uid !== user.uid) return;
      renderAccount(user, nick, currentProfileData.xp);
      renderProfile(user, nick, currentProfileData, currentRecentVotes);
      void syncLeaderboardEntry(db, user, currentProfileData).catch((error) => console.warn("Ranking ainda não sincronizado:", error));
    } else {
      renderAccount(user, "Definir nick");
      title.textContent = "Escolha seu nick";
      description.textContent = "Seu primeiro acesso precisa de um nome de jogador.";
      nickForm.hidden = false;
      signedIn.hidden = true;
      nickInput.focus();
    }
  } catch (error) {
    console.error(error);
    renderAccount(user, user.displayName || "Jogador");
    accountStatus.textContent = "Não foi possível carregar seu nick. Confira as regras do Firestore.";
    showStatus("Não foi possível carregar seu perfil. Confira as regras do Firestore e tente novamente.");
    description.textContent = "Sua conta Google está conectada, mas o perfil não carregou.";
  }
});

function renderProfile(user, nick, data = currentProfileData, recentVotes = currentRecentVotes) {
  nickForm.hidden = true;
  signedIn.hidden = false;
  profileCard.classList.add("profile-card--dashboard");
  title.textContent = "Seu perfil";
  description.textContent = "Boas-vindas à Loner Games.";
  $("#nome-nick").textContent = nick;
  $("#email").textContent = user.email || "";
  const avatar = $("#avatar");
  if (user.photoURL) {
    avatar.src = user.photoURL;
    avatar.hidden = false;
  } else {
    avatar.hidden = true;
  }
  renderProgress(data, recentVotes);
}

async function loadVotedGames(uid, data = {}) {
  const latestByGame = new Map();
  try {
    const votes = await getDocs(query(collection(db, "gameVotes"), where("uid", "==", uid)));
    for (const voteDoc of votes.docs) {
      const vote = voteDoc.data();
      const rating = Number(vote.rating);
      if (!gameCatalog.some((game) => game.id === vote.gameId) || !Number.isFinite(rating) || rating < 0.5 || rating > 5 || !Number.isInteger(rating * 2)) continue;
      const timestamp = typeof vote.updatedAt?.toMillis === "function" ? vote.updatedAt.toMillis() : 0;
      const existing = latestByGame.get(vote.gameId);
      if (!existing || timestamp > existing.votedAt) latestByGame.set(vote.gameId, { gameId: vote.gameId, rating, votedAt: timestamp });
    }
  } catch (error) {
    console.warn("Não foi possível carregar as datas dos votos; usando as avaliações do perfil:", error);
  }

  for (const [gameId, rawRating] of Object.entries(data.gameRatings || {})) {
    const rating = Number(rawRating);
    if (!gameCatalog.some((game) => game.id === gameId) || !Number.isFinite(rating) || rating < 0.5 || rating > 5 || !Number.isInteger(rating * 2)) continue;
    if (!latestByGame.has(gameId)) {
      const savedDate = Number(data.gameRatingDates?.[gameId]) || 0;
      latestByGame.set(gameId, { gameId, rating, votedAt: savedDate });
    }
  }

  return [...latestByGame.values()].sort((left, right) => right.votedAt - left.votedAt
    || gameCatalog.findIndex((game) => game.id === right.gameId) - gameCatalog.findIndex((game) => game.id === left.gameId));
}

function getFavoriteIds(data = currentProfileData, recentVotes = currentRecentVotes) {
  const votedIds = new Set(recentVotes.map((vote) => vote.gameId));
  return [...new Set((Array.isArray(data.favoriteGameIds) ? data.favoriteGameIds : [])
    .filter((gameId) => votedIds.has(gameId) && gameCatalog.some((game) => game.id === gameId)))].slice(0, 3);
}

function renderProgress(data = {}, recentVotes = currentRecentVotes) {
  const totalXp = Math.max(0, Math.floor(Number(data.xp) || 0));
  const ratings = Object.entries(data.gameRatings || {}).filter(([, value]) => Number.isFinite(Number(value)) && Number(value) >= 0.5 && Number(value) <= 5 && Number.isInteger(Number(value) * 2));

  // Cada nível custa 100 XP a mais que o anterior, sem um nível máximo.
  const transitions = Math.max(0, Math.floor((-75 + Math.sqrt(5625 + 100 * totalXp)) / 50));
  const level = transitions + 1;
  const xpAtLevelStart = 25 * transitions * transitions + 75 * transitions;
  const xpIntoLevel = totalXp - xpAtLevelStart;
  const xpForNextLevel = 100 + 50 * transitions;
  const progress = Math.min(100, Math.floor((xpIntoLevel / xpForNextLevel) * 100));

  $("#player-level").textContent = level.toLocaleString("pt-BR");
  $("#xp-total").textContent = `${totalXp.toLocaleString("pt-BR")} XP`;
  $("#xp-progress-fill").style.width = `${progress}%`;
  $("#xp-progress").setAttribute("aria-valuenow", String(progress));
  const nextLevel = (level + 1).toLocaleString("pt-BR");
  $("#xp-next-label").textContent = `${xpIntoLevel.toLocaleString("pt-BR")} de ${xpForNextLevel.toLocaleString("pt-BR")} XP para o nível ${nextLevel}`;
  $("#rated-count").textContent = ratings.length.toLocaleString("pt-BR");
  renderFavoriteGames(data, recentVotes);
  renderRecentGames(recentVotes);
}

function makeGameImage(game, className) {
  const art = document.createElement("div");
  art.className = className;
  const image = document.createElement("img");
  image.src = game.image;
  image.alt = `Capa de ${game.title}`;
  image.loading = "lazy";
  art.append(image);
  return art;
}

function renderRecentGames(recentVotes = currentRecentVotes) {
  const container = $("#profile-recent-games");
  const recent = recentVotes.slice(0, 3);
  container.replaceChildren();
  $("#recent-games-empty").hidden = recent.length > 0;

  for (const vote of recent) {
    const game = gameCatalog.find((item) => item.id === vote.gameId);
    if (!game) continue;
    const card = document.createElement("article");
    card.className = "profile-recent-card";
    const link = document.createElement("a");
    link.className = "profile-recent-link";
    link.href = game.href;
    link.append(makeGameImage(game, "profile-recent-art"));
    const copy = document.createElement("div");
    copy.className = "profile-recent-copy";
    const gameTitle = document.createElement("h4");
    gameTitle.textContent = game.title;
    const label = document.createElement("p");
    label.className = "profile-vote-label";
    label.textContent = "SUA AVALIAÇÃO";
    const result = document.createElement("div");
    result.className = "profile-vote-result";
    const stars = document.createElement("span");
    stars.className = "profile-vote-stars";
    stars.setAttribute("aria-label", `${vote.rating} de 5 estrelas`);
    const wholeStars = Math.floor(vote.rating);
    stars.textContent = `${"★".repeat(wholeStars)}${vote.rating % 1 ? "½" : ""}${"☆".repeat(5 - Math.ceil(vote.rating))}`;
    const score = document.createElement("strong");
    score.textContent = `${vote.rating.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} / 5`;
    result.append(stars, score);
    copy.append(gameTitle, label, result);
    link.append(copy);
    card.append(link);
    container.append(card);
  }
}

function renderFavoriteGames(data = currentProfileData, recentVotes = currentRecentVotes) {
  const favorites = getFavoriteIds(data, recentVotes);
  const container = favoriteSlots;
  container.replaceChildren();
  $("#favorite-count").textContent = `${favorites.length}/3`;

  for (let slot = 0; slot < 3; slot += 1) {
    const gameId = favorites[slot];
    const game = gameCatalog.find((item) => item.id === gameId);
    if (!game) {
      const add = document.createElement("button");
      add.type = "button";
      add.className = "profile-favorite-card is-empty favorite-add-button";
      add.dataset.favoriteSlot = String(favorites.length);
      const plus = document.createElement("span");
      plus.setAttribute("aria-hidden", "true");
      plus.textContent = "+";
      const label = document.createElement("span");
      label.textContent = "Adicionar favorito";
      add.append(plus, label);
      container.append(add);
      continue;
    }

    const card = document.createElement("article");
    card.className = "profile-favorite-card";
    const link = document.createElement("a");
    link.className = "profile-favorite-link";
    link.href = game.href;
    link.append(makeGameImage(game, "profile-favorite-art"));
    const copy = document.createElement("div");
    copy.className = "profile-favorite-copy";
    const gameTitle = document.createElement("h4");
    gameTitle.textContent = game.title;
    copy.append(gameTitle);
    link.append(copy);
    const actions = document.createElement("div");
    actions.className = "profile-favorite-actions";
    const change = document.createElement("button");
    change.type = "button";
    change.className = "favorite-action-button";
    change.dataset.favoriteSlot = String(slot);
    change.textContent = "Trocar";
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "favorite-action-button remove";
    remove.dataset.removeFavorite = String(slot);
    remove.textContent = "Remover";
    actions.append(change, remove);
    card.append(link, actions);
    container.append(card);
  }
}

function renderFavoritePicker() {
  const queryText = favoriteSearch.value.trim().toLocaleLowerCase("pt-BR");
  const currentFavorites = getFavoriteIds();
  const selectedInSlot = currentFavorites[activeFavoriteSlot];
  const available = currentRecentVotes
    .map((vote) => ({ vote, game: gameCatalog.find((item) => item.id === vote.gameId) }))
    .filter(({ game }) => game && (game.id === selectedInSlot || !currentFavorites.includes(game.id)))
    .filter(({ game }) => game.title.toLocaleLowerCase("pt-BR").includes(queryText));
  favoritePickerList.replaceChildren();
  favoritePickerEmpty.hidden = available.length > 0;

  for (const { vote, game } of available) {
    const option = document.createElement("button");
    option.type = "button";
    option.className = "favorite-picker-option";
    option.dataset.selectFavorite = game.id;
    const image = document.createElement("img");
    image.src = game.image;
    image.alt = "";
    const name = document.createElement("strong");
    name.textContent = game.title;
    const rating = document.createElement("span");
    rating.textContent = `${vote.rating} / 5 ★`;
    option.append(image, name, rating);
    favoritePickerList.append(option);
  }
}

function openFavoritePicker(slot) {
  activeFavoriteSlot = slot;
  favoriteSearch.value = "";
  renderFavoritePicker();
  favoritePicker.showModal();
  favoriteSearch.focus();
}

async function saveFavoriteSelection(slot, selectedGameId) {
  if (!currentUser || savingFavorites) return;
  const favorites = getFavoriteIds();
  while (favorites.length < 3) favorites.push("");
  favorites[slot] = selectedGameId;
  const nextFavorites = [...new Set(favorites.filter(Boolean))].slice(0, 3);
  savingFavorites = true;
  showStatus("Salvando seus favoritos…");
  try {
    await setDoc(doc(db, "users", currentUser.uid), {
      favoriteGameIds: nextFavorites,
      updatedAt: serverTimestamp()
    }, { merge: true });
    currentProfileData = { ...currentProfileData, favoriteGameIds: nextFavorites };
    renderFavoriteGames(currentProfileData, currentRecentVotes);
    favoritePicker.close();
    try {
      await syncLeaderboardEntry(db, currentUser, currentProfileData);
    } catch (error) {
      console.warn("Favoritos salvos, mas o perfil público ainda não foi atualizado:", error);
    }
    showStatus("Seus jogos favoritos foram atualizados.", true);
  } catch (error) {
    console.error(error);
    showStatus("Não foi possível salvar seus favoritos. Confira as regras do Firestore e tente novamente.");
  } finally {
    savingFavorites = false;
  }
}

loginButton.addEventListener("click", async () => {
  loginButton.disabled = true;
  showStatus("Abrindo o login do Google…");
  try {
    await signInWithPopup(auth, new GoogleAuthProvider());
  } catch (error) {
    console.error(error);
    const messages = {
      "auth/popup-closed-by-user": "A janela de login foi fechada antes de terminar.",
      "auth/unauthorized-domain": "Este endereço ainda não está autorizado no Firebase Authentication.",
      "auth/popup-blocked": "O navegador bloqueou a janela. Permita pop-ups e tente novamente."
    };
    showStatus(messages[error.code] || "Não foi possível entrar com Google. Confira a configuração do Firebase e tente novamente.");
  } finally {
    loginButton.disabled = false;
  }
});

nickForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!currentUser) return;
  const nick = nickInput.value.trim();
  if (!/^[A-Za-z0-9_]{3,20}$/.test(nick)) {
    showStatus("O nick deve ter de 3 a 20 caracteres: letras, números ou _.");
    return;
  }
  const saveButton = nickForm.querySelector("button[type='submit']");
  saveButton.disabled = true;
  showStatus("Salvando seu nick…");
  try {
    await setDoc(doc(db, "users", currentUser.uid), {
      nick,
      email: currentUser.email || "",
      displayName: currentUser.displayName || "",
      createdAt: serverTimestamp()
    }, { merge: true });
    currentProfileData = { ...currentProfileData, nick };
    renderAccount(currentUser, nick, currentProfileData.xp);
    renderProfile(currentUser, nick, currentProfileData);
    void syncLeaderboardEntry(db, currentUser, currentProfileData).catch((error) => console.warn("Ranking ainda não sincronizado:", error));
    showStatus("Perfil criado com sucesso!", true);
  } catch (error) {
    console.error(error);
    showStatus("Não foi possível salvar. Confira as regras do Firestore e tente de novo.");
  } finally {
    saveButton.disabled = false;
  }
});

$("#sair").addEventListener("click", async () => {
  try {
    await signOut(auth);
  } catch (error) {
    console.error(error);
    showStatus("Não foi possível sair da conta. Tente novamente.");
  }
});

favoriteSlots.addEventListener("click", (event) => {
  const changeButton = event.target.closest("[data-favorite-slot]");
  if (changeButton) {
    openFavoritePicker(Number(changeButton.dataset.favoriteSlot));
    return;
  }
  const removeButton = event.target.closest("[data-remove-favorite]");
  if (removeButton) void saveFavoriteSelection(Number(removeButton.dataset.removeFavorite), "");
});

favoritePickerList.addEventListener("click", (event) => {
  const option = event.target.closest("[data-select-favorite]");
  if (option) void saveFavoriteSelection(activeFavoriteSlot, option.dataset.selectFavorite);
});

favoriteSearch.addEventListener("input", renderFavoritePicker);
$("#close-favorite-picker").addEventListener("click", () => favoritePicker.close());
favoritePicker.addEventListener("click", (event) => {
  if (event.target === favoritePicker) favoritePicker.close();
});


