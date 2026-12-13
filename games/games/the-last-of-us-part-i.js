import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";
import { collection, doc, getDoc, getDocs, query, runTransaction, serverTimestamp, setDoc, where } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";
import { auth, db } from "../../perfil/firebase.js?v=2";
import { syncLeaderboardEntry } from "../../ranking/leaderboard-data.js?v=1";

const GAME_ID = "the-last-of-us-part-i";
const RATING_XP = 25;
const ratingButtons = [...document.querySelectorAll(".rating-star")];
const ratingHint = document.querySelector("#rating-hint");
const communityRatingLabel = document.querySelector("#community-rating-label");
const communityRatingStars = document.querySelector("#community-rating-stars");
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
  const currentRating = Number(ratings[GAME_ID]) || 0;

  for (const button of ratingButtons) {
    const value = Number(button.dataset.rating);
    button.disabled = !ready || busy;
    button.classList.toggle("selected", value <= currentRating);
    button.setAttribute("aria-pressed", String(value === currentRating));
  }

  if (!currentUser) {
    ratingHint.textContent = "Entre e escolha uma nota.";
    profileLink.hidden = true;
    return;
  }
  if (!profileData?.nick) {
    ratingHint.textContent = "Finalize seu perfil para liberar as avaliações.";
    profileLink.hidden = false;
    return;
  }

  profileLink.hidden = true;
  ratingHint.textContent = currentRating
    ? `Sua nota: ${currentRating} de 5 estrelas. Alterar a nota não repete o bônus de XP.`
    : `Sua primeira avaliação deste jogo rende ${RATING_XP} XP.`;
}

async function loadCommunityRating() {
  try {
    const votes = await getDocs(query(collection(db, "gameVotes"), where("gameId", "==", GAME_ID)));
    const values = votes.docs.map((vote) => Number(vote.data().rating)).filter((value) => Number.isInteger(value) && value >= 1 && value <= 5);
    communityRatingStars.replaceChildren();
    if (!values.length) {
      communityRatingLabel.textContent = "Média da comunidade: ainda sem votos.";
      return;
    }
    const average = values.reduce((sum, value) => sum + value, 0) / values.length;
    for (let index = 0; index < 5; index += 1) {
      const star = document.createElement("span");
      star.textContent = "★";
      star.style.setProperty("--star-fill", `${Math.max(0, Math.min(1, average - index)) * 100}%`);
      communityRatingStars.append(star);
    }
    communityRatingLabel.textContent = `Média da comunidade: ${average.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} de 5 · ${values.length} ${values.length === 1 ? "voto" : "votos"}`;
  } catch (error) {
    console.error("Não foi possível carregar a média das avaliações:", error);
    communityRatingLabel.textContent = "Média da comunidade indisponível.";
    communityRatingStars.replaceChildren();
  }
}

async function refreshProfile(user) {
  const snapshot = await getDoc(doc(db, "users", user.uid));
  if (currentUser?.uid !== user.uid) return;
  profileData = snapshot.exists() ? snapshot.data() : null;
  renderActions();
  const savedRating = Number(profileData?.gameRatings?.[GAME_ID]);
  if (Number.isInteger(savedRating) && savedRating >= 1 && savedRating <= 5) {
    try {
      const voteReference = doc(db, "gameVotes", `${GAME_ID}_${user.uid}`);
      const voteSnapshot = await getDoc(voteReference);
      if (!voteSnapshot.exists()) {
        await setDoc(voteReference, {
          gameId: GAME_ID,
          uid: user.uid,
          rating: savedRating,
          updatedAt: serverTimestamp()
        });
      }
    } catch (error) {
      console.warn("Não foi possível sincronizar seu voto antigo:", error);
    }
    void loadCommunityRating();
  }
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
      const voteReference = doc(db, "gameVotes", `${GAME_ID}_${user.uid}`);
      transaction.set(reference, { gameRatings: ratings, xp, updatedAt: serverTimestamp() }, { merge: true });
      transaction.set(voteReference, { gameId: GAME_ID, uid: user.uid, rating, updatedAt: serverTimestamp() });
      return { ...data, gameRatings: ratings, xp, xpAwarded };
    });
    const { xpAwarded, ...savedData } = result;
    profileData = savedData;
    try { await syncLeaderboardEntry(db, user, profileData); }
    catch (error) { console.warn("Ranking ainda não sincronizado:", error); }
    renderActions();
    showStatus(xpAwarded ? `Avaliação salva! Você ganhou ${xpAwarded} XP.` : "Sua avaliação foi atualizada!", true);
    void loadCommunityRating();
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

for (const button of ratingButtons) {
  button.addEventListener("click", () => void saveRating(Number(button.dataset.rating)));
}
void loadCommunityRating();
