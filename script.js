import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";
import { auth, db } from "./perfil/firebase.js?v=2";

const loginButton = document.querySelector("#entrar-google");
const account = document.querySelector("#conta-logada");
const status = document.querySelector("#status-conta");
const nickLabel = document.querySelector("#nick-usuario");
const avatar = document.querySelector("#foto-usuario");
const siteRoot = document.querySelector('meta[name="site-root"]')?.content || "./";

function showStatus(message) {
  status.textContent = message;
}

function showLoggedOut() {
  window.LonerHeaderCache?.clear();
  loginButton.hidden = false;
  account.hidden = true;
}

async function showLoggedIn(user) {
  loginButton.hidden = true;
  account.hidden = false;
  const cached = window.LonerHeaderCache?.read();
  const initialNick = cached?.uid === user.uid ? cached.nick : (user.displayName || "Jogador");
  nickLabel.textContent = initialNick;
  window.LonerHeaderCache?.renderProgress(cached?.uid === user.uid ? cached.xp : 0);
  avatar.hidden = !user.photoURL;
  if (user.photoURL) {
    avatar.src = user.photoURL;
    avatar.alt = `Foto de perfil de ${user.displayName || "jogador"}`;
  }

  try {
    const profileSnapshot = await getDoc(doc(db, "users", user.uid));
    const profileData = profileSnapshot.exists() ? profileSnapshot.data() : {};
    const nick = profileData.nick || "";
    if (nick) {
      nickLabel.textContent = nick;
      window.LonerHeaderCache?.save(user, nick, profileData.xp);
    } else {
      nickLabel.textContent = "Definir nick";
      window.LonerHeaderCache?.save(user, "Definir nick", 0);
      showStatus("Seu perfil precisa de um nick. Abra Ir para o Perfil para concluir o cadastro.");
    }
  } catch (error) {
    console.error(error);
    showStatus("Não foi possível carregar seu nick. Confira as regras do Firestore.");
  }
}

onAuthStateChanged(auth, (user) => {
  showStatus("");
  if (user) {
    void showLoggedIn(user);
  } else {
    showLoggedOut();
  }
});

loginButton.addEventListener("click", async () => {
  loginButton.disabled = true;
  showStatus("Abrindo o login do Google…");
  try {
    const result = await signInWithPopup(auth, new GoogleAuthProvider());
    const profileSnapshot = await getDoc(doc(db, "users", result.user.uid));
    if (!profileSnapshot.exists() || !profileSnapshot.data().nick) {
      window.location.assign(`${siteRoot}perfil/perfil.html`);
      return;
    }
    showStatus("");
  } catch (error) {
    console.error(error);
    const messages = {
      "auth/popup-closed-by-user": "A janela de login foi fechada antes de terminar.",
      "auth/unauthorized-domain": "Este endereço ainda não está autorizado no Firebase Authentication.",
      "auth/popup-blocked": "O navegador bloqueou a janela. Permita pop-ups e tente novamente."
    };
    showStatus(messages[error.code] || "Não foi possível entrar com Google. Tente novamente.");
  } finally {
    loginButton.disabled = false;
  }
});
