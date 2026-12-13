import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";
import { doc, getDoc, runTransaction, serverTimestamp } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";
import { auth, db } from "../../perfil/firebase.js?v=2";
import { syncLeaderboardEntry } from "../../ranking/leaderboard-data.js?v=1";

const GAME_ID = "the-last-of-us-part-i";
const RATING_XP = 25;
const COMPLETION_XP = 100;
const ratingButtons = [...document.querySelectorAll(".rating-star")];
const completeButton = document.querySelector("#complete-game");
const ratingHint = document.querySelector("#rating-hint");
const completionHint = document.querySelector("#completion-hint");
const status = document.querySelector("#game-action-status");
const profileLink = document.querySelector("#finish-profile-link");

let currentUser = null;
let profileData = null;
let busy = false;

function showStatus(message, success = false) {
  status.textContent = message;
  status.classList.toggle("success", success);
}

function renderActions() {
  const ready = Boolean(currentUser && profileData?.nick);
  const ratings = profileData?.gameRatings || {};
  const completions = profileData?.completedGames || {};
  const currentRating = Number(ratings[GAME_ID]) || 0;
  const completed = completions[GAME_ID] === true;

  for (const button of ratingButtons) {
    const value = Number(button.dataset.rating);
    button.disabled = !ready || busy;
    button.classList.toggle("selected", value <= currentRating);
    button.setAttribute("aria-pressed", String(value === currentRating));
  }

  completeButton.disabled = !ready || busy || completed;
  completeButton.classList.toggle("completed", completed);
  completeButton.textContent = completed ? "Jogo zerado ✓" : "Marcar como zerado";

  if (!currentUser) {
    ratingHint.textContent = "Entre e escolha uma nota.";
    completionHint.textContent = "Marque como zerado para registrar no perfil e ganhar XP.";
    profileLink.hidden = true;
    return;
  }
  if (!profileData?.nick) {
    ratingHint.textContent = "Finalize seu perfil para liberar as avaliações.";
    completionHint.textContent = "Seu progresso será salvo na sua conta.";
    profileLink.hidden = false;
    return;
  }

  profileLink.hidden = true;
  ratingHint.textContent = currentRating
    ? `Sua nota: ${currentRating} de 5 estrelas. Alterar a nota não repete o bônus.`
    : `Sua primeira avaliação deste jogo rende ${RATING_XP} XP.`;
  completionHint.textContent = completed
    ? `Registrado no seu perfil. Bônus de ${COMPLETION_XP} XP recebido.`
    : `Marcar como zerado rende ${COMPLETION_XP} XP uma única vez.`;
}

async function refreshProfile(user) {
  const snapshot = await getDoc(doc(db, "users", user.uid));
  if (currentUser?.uid !== user.uid) return;
  profileData = snapshot.exists() ? snapshot.data() : null;
  renderActions();
  if (!profileData?.nick) {
    showStatus("Entre com seu nick para avaliar jogos e registrar seu progresso.");
  } else {
    showStatus("");
  }
}

onAuthStateChanged(auth, async (user) => {
  currentUser = user;
  profileData = null;
  renderActions();
  if (!user) {
    showStatus("Entre com Google para avaliar e registrar seu progresso.");
    return;
  }
  showStatus("Carregando seus dados…");
  try {
    await refreshProfile(user);
  } catch (error) {
    console.error(error);
    showStatus("Não foi possível carregar seu progresso. Confira as regras do Firestore.");
  }
});

async function saveRating(rating) {
  if (!currentUser || !profileData?.nick || busy) return;
  busy = true;
  renderActions();
  showStatus("Salvando sua avaliação…");
  try {
    const user = currentUser;
    const result = await runTransaction(db, async (transaction) => {
      const reference = doc(db, "users", user.uid);
      const snapshot = await transaction.get(reference);
      if (!snapshot.exists() || !snapshot.data().nick) throw new Error("profile-required");
      const data = snapshot.data();
      const ratings = { ...(data.gameRatings || {}) };
      const firstRating = !Number(ratings[GAME_ID]);
      const xpAwarded = firstRating ? RATING_XP : 0;
      ratings[GAME_ID] = rating;
      const xp = (Number(data.xp) || 0) + xpAwarded;
      transaction.set(reference, { gameRatings: ratings, xp, updatedAt: serverTimestamp() }, { merge: true });
      return { ...data, gameRatings: ratings, xp, xpAwarded };
    });
    const { xpAwarded, ...savedData } = result;
    profileData = savedData;
    try { await syncLeaderboardEntry(db, user, profileData); }
    catch (error) { console.warn("Ranking ainda não sincronizado:", error); }
    renderActions();
    showStatus(xpAwarded ? `Avaliação salva! Você ganhou ${xpAwarded} XP.` : "Sua avaliação foi atualizada!", true);
  } catch (error) {
    console.error(error);
    showStatus(error.code === "permission-denied"
      ? "O Firestore bloqueou a gravação. Atualize as regras para permitir que cada usuário altere seu próprio documento."
      : "Não foi possível salvar a avaliação. Tente novamente.");
  } finally {
    busy = false;
    renderActions();
  }
}

async function markCompleted() {
  if (!currentUser || !profileData?.nick || busy) return;
  busy = true;
  renderActions();
  showStatus("Salvando seu progresso…");
  try {
    const user = currentUser;
    const result = await runTransaction(db, async (transaction) => {
      const reference = doc(db, "users", user.uid);
      const snapshot = await transaction.get(reference);
      if (!snapshot.exists() || !snapshot.data().nick) throw new Error("profile-required");
      const data = snapshot.data();
      const completedGames = { ...(data.completedGames || {}) };
      if (completedGames[GAME_ID] === true) return { ...data, completedGames, xpAwarded: 0 };
      completedGames[GAME_ID] = true;
      const xp = (Number(data.xp) || 0) + COMPLETION_XP;
      transaction.set(reference, { completedGames, xp, updatedAt: serverTimestamp() }, { merge: true });
      return { ...data, completedGames, xp, xpAwarded: COMPLETION_XP };
    });
    const { xpAwarded, ...savedData } = result;
    profileData = savedData;
    try { await syncLeaderboardEntry(db, user, profileData); }
    catch (error) { console.warn("Ranking ainda não sincronizado:", error); }
    renderActions();
    showStatus(xpAwarded ? `Jogo registrado como zerado! Você ganhou ${xpAwarded} XP.` : "Este jogo já está registrado no seu perfil.", true);
  } catch (error) {
    console.error(error);
    showStatus(error.code === "permission-denied"
      ? "O Firestore bloqueou a gravação. Atualize as regras para permitir que cada usuário altere seu próprio documento."
      : "Não foi possível salvar seu progresso. Tente novamente.");
  } finally {
    busy = false;
    renderActions();
  }
}

for (const button of ratingButtons) {
  button.addEventListener("click", () => void saveRating(Number(button.dataset.rating)));
}
completeButton.addEventListener("click", () => void markCompleted());
