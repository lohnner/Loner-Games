import { GoogleAuthProvider, signInWithPopup, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";
import { doc, getDoc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";
import { auth, db } from "./firebase.js?v=3";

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

const gameTitles = {
  "the-last-of-us-part-i": "The Last of Us Part I"
};
let currentProfileData = {};

function showStatus(message, success = false) {
  status.textContent = message;
  status.classList.toggle("success", success);
}

function renderAccount(user, nick = "") {
  loginButton.hidden = Boolean(user);
  account.hidden = !user;
  accountStatus.textContent = "";
  if (!user) return;

  const cached = window.LonerHeaderCache?.read();
  accountNick.textContent = nick || (cached?.uid === user.uid ? cached.nick : "") || user.displayName || "Jogador";
  window.LonerHeaderCache?.save(user, accountNick.textContent);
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
      renderAccount(user, nick);
      renderProfile(user, nick, currentProfileData);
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
  const completed = Object.entries(data.completedGames || {}).filter(([, value]) => value === true);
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
  $("#xp-next-label").textContent = `${xpIntoLevel.toLocaleString("pt-BR")} de ${xpForNextLevel.toLocaleString("pt-BR")} XP para o nível ${ (level + 1).toLocaleString("pt-BR") }`;
  $("#completed-count").textContent = completed.length.toLocaleString("pt-BR");
  $("#rated-count").textContent = ratings.length.toLocaleString("pt-BR");

  const completedList = $("#completed-game-list");
  completedList.replaceChildren();
  if (completed.length) {
    for (const [gameId] of completed) {
      const item = document.createElement("li");
      item.textContent = gameTitles[gameId] || gameId;
      completedList.append(item);
    }
  } else {
    const empty = document.createElement("li");
    empty.className = "profile-list-empty";
    empty.textContent = "Seus jogos zerados aparecerão aqui.";
    completedList.append(empty);
  }

  const ratedList = $("#rated-game-list");
  ratedList.replaceChildren();
  if (ratings.length) {
    for (const [gameId, rating] of ratings) {
      const item = document.createElement("li");
      const name = document.createElement("span");
      const score = document.createElement("strong");
      name.textContent = gameTitles[gameId] || gameId;
      score.textContent = `${rating}/5 ★`;
      item.append(name, score);
      ratedList.append(item);
    }
  } else {
    const empty = document.createElement("li");
    empty.className = "profile-list-empty";
    empty.textContent = "Suas avaliações aparecerão aqui.";
    ratedList.append(empty);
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
    renderAccount(currentUser, nick);
    renderProfile(currentUser, nick, currentProfileData);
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


