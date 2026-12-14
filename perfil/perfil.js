import { GoogleAuthProvider, signInWithPopup, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";
import { doc, getDoc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";
import { auth, db } from "./firebase.js?v=3";
import { syncLeaderboardEntry } from "../ranking/leaderboard-data.js?v=1";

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

const gameCatalog = [
  {
    id: "the-last-of-us-part-i",
    title: "The Last of Us Part I",
    category: "Ação e aventura",
    href: "../games/games/the-last-of-us-part-i.html",
    image: "https://blog.fr.playstation.com/tachyon/sites/10/2022/06/a8a02681ccb40fdfdcfa1bdebaf2b78016a60182-scaled.jpg"
  },
  {
    id: "rob-run",
    title: "ROB RUN",
    category: "Ação e extração",
    href: "../games/games/rob-run.html",
    image: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/4262460/db8e0cf43c9475b96fb9446b4908de79fcb9f619/header.jpg?t=1795595062"
  },
  {
    id: "exodus",
    title: "EXODUS",
    category: "RPG e ficção científica",
    href: "../games/games/exodus.html",
    image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/3230960/c7daff445142b7d24677b2e962bd84314da0b813/header.jpg?t=1797018902"
  },
  {
    id: "tomb-raider-legacy-of-atlantis",
    title: "Tomb Raider: Legacy of Atlantis",
    category: "Ação e aventura",
    href: "../games/games/tomb-raider-legacy-of-atlantis.html",
    image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/3558670/d0d4229807e9bd939c2374cb94a1264aa1386398/header.jpg?t=1797006732"
  },
  {
    id: "back-4-blood-2",
    title: "Back 4 Blood 2",
    category: "FPS cooperativo e ação",
    href: "../games/games/back-4-blood-2.html",
    image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2411680/6ba12a972d1cba6c548321d53b4ca29acec4180b/header.jpg?t=1796962559"
  }
];
let currentProfileData = {};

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
      renderAccount(user, nick, currentProfileData.xp);
      renderProfile(user, nick, currentProfileData);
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

function renderProfile(user, nick, data = currentProfileData) {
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
  renderProgress(data);
}

function renderProgress(data = {}) {
  const totalXp = Math.max(0, Math.floor(Number(data.xp) || 0));
  const ratings = Object.entries(data.gameRatings || {}).filter(([, value]) => Number.isInteger(value) && value >= 1 && value <= 5);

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
  renderGameLibrary(data, $("#library-search").value);
}

function renderGameLibrary(data = {}, query = "") {
  const library = $("#profile-game-library");
  const normalizedQuery = query.trim().toLocaleLowerCase("pt-BR");
  const games = gameCatalog.filter((game) => `${game.title} ${game.category}`.toLocaleLowerCase("pt-BR").includes(normalizedQuery));
  library.replaceChildren();
  $("#library-empty").hidden = games.length > 0;

  for (const game of games) {
    const rating = Number(data.gameRatings?.[game.id]) || 0;
    const card = document.createElement("a");
    card.className = "profile-game-card";
    card.href = game.href;

    const art = document.createElement("div");
    art.className = "profile-game-art";
    const image = document.createElement("img");
    image.src = game.image;
    image.alt = `Capa de ${game.title}`;
    image.loading = "lazy";
    art.append(image);

    const copy = document.createElement("div");
    copy.className = "profile-game-copy";
    const category = document.createElement("span");
    category.className = "profile-game-category";
    category.textContent = game.category;
    const title = document.createElement("h4");
    title.textContent = game.title;
    const details = document.createElement("div");
    details.className = "profile-game-details";
    const score = document.createElement("span");
    score.className = rating ? "game-rating-chip has-rating" : "game-rating-chip";
    score.textContent = rating ? `${rating} estrelas` : "Ainda não votou";
    details.append(score);
    copy.append(category, title, details);
    card.append(art, copy);
    library.append(card);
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

$("#library-search").addEventListener("input", (event) => {
  renderGameLibrary(currentProfileData, event.currentTarget.value);
});


