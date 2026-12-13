import { GoogleAuthProvider, signInWithPopup, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";
import { doc, getDoc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";
import { auth, db } from "./firebase.js?v=2";

const $ = (seletor) => document.querySelector(seletor);
const loginButton = $("#entrar-google");
const nickForm = $("#form-nick");
const nickInput = $("#nick");
const signedIn = $("#perfil-logado");
const status = $("#status");
const title = $("#titulo");
const description = $("#descricao");

function showStatus(message, success = false) {
  status.textContent = message;
  status.classList.toggle("success", success);
}

let currentUser = null;

onAuthStateChanged(auth, async (user) => {
  currentUser = user;
  showStatus("");
  if (!user) {
    loginButton.hidden = false;
    signedIn.hidden = true;
    nickForm.hidden = true;
    title.textContent = "Entre no jogo";
    description.textContent = "Use sua conta Google para acessar seu perfil.";
    return;
  }

  loginButton.hidden = true;
  title.textContent = "Quase lá!";
  description.textContent = "Estamos carregando seu perfil.";
  try {
    const userRef = doc(db, "users", user.uid);
    const userSnapshot = await getDoc(userRef);
    if (userSnapshot.exists() && userSnapshot.data().nick) {
      renderProfile(user, userSnapshot.data().nick);
    } else {
      title.textContent = "Escolha seu nick";
      description.textContent = "Seu primeiro acesso precisa de um nome de jogador.";
      nickForm.hidden = false;
      signedIn.hidden = true;
      nickInput.focus();
    }
  } catch (error) {
    console.error(error);
    showStatus("Não foi possível carregar seu perfil. Confira as regras do Firestore e tente novamente.");
    description.textContent = "Sua conta Google está conectada, mas o perfil não carregou.";
  }
});

function renderProfile(user, nick) {
  nickForm.hidden = true;
  signedIn.hidden = false;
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
    });
    renderProfile(currentUser, nick);
    showStatus("Perfil criado com sucesso!", true);
  } catch (error) {
    console.error(error);
    showStatus("Não foi possível salvar. Confira as regras do Firestore e tente de novo.");
  } finally {
    saveButton.disabled = false;
  }
});

$("#sair").addEventListener("click", async () => {
  if (!auth) return;
  try {
    await signOut(auth);
  } catch (error) {
    console.error(error);
    showStatus("Não foi possível sair da conta. Tente novamente.");
  }
});


