import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";
import { collection, doc, getDoc, getDocs, query, runTransaction, serverTimestamp, setDoc, where } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";
import { auth, db } from "../../perfil/firebase.js?v=2";
import { syncLeaderboardEntry } from "../../ranking/leaderboard-data.js?v=2";

const GAME_ID = "the-last-of-us-part-i";
const RATING_XP = 25;
const ratingButtons = [...document.querySelectorAll(".rating-star")];
const communityRatingLabel = document.querySelector("#community-rating-label");
const communityRatingStars = document.querySelector("#community-rating-stars");
const communityRatingValue = document.querySelector("#community-rating-value");
const communityRatingCount = document.querySelector("#community-rating-count");
const personalRatingValue = document.querySelector("#personal-rating-value");
const status = document.querySelector("#game-action-status");
const profileLink = document.querySelector("#finish-profile-link");

let currentUser = null;
let profileData = null;
let busy = false;
const isValidRating = (value) => Number.isFinite(value) && value >= 0.5 && value <= 5 && Number.isInteger(value * 2);

function showStatus(message, success = false) {
  status.textContent = message;
  status.classList.toggle("success", success);
}

function renderActions() {
  const ready = Boolean(currentUser && profileData?.nick);
  const ratings = profileData?.gameRatings || {};
  const currentRating = Number(ratings[GAME_ID]) || 0;
  personalRatingValue.textContent = currentRating ? currentRating.toLocaleString("pt-BR", { minimumFractionDigits: currentRating % 1 ? 1 : 0, maximumFractionDigits: 1 }) : "\u2014";

  for (const button of ratingButtons) {
    const value = Number(button.dataset.rating);
    button.disabled = !ready || busy;
    button.setAttribute("aria-label", `${(value - 0.5).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} ou ${value} estrelas`);
    const fill = Math.max(0, Math.min(1, currentRating - value + 1));
    button.classList.toggle("selected", fill === 1);
    button.classList.toggle("half-selected", fill > 0 && fill < 1);
    button.setAttribute("aria-pressed", String(fill === 1));
  }

  if (!currentUser) {
    profileLink.hidden = true;
    return;
  }
  if (!profileData?.nick) {
    profileLink.hidden = false;
    return;
  }

  profileLink.hidden = true;
}

async function loadCommunityRating() {
  try {
    const votes = await getDocs(query(collection(db, "gameVotes"), where("gameId", "==", GAME_ID)));
    const values = votes.docs.map((vote) => Number(vote.data().rating)).filter((value) => isValidRating(value));
    communityRatingStars.replaceChildren();
    communityRatingValue.textContent = "\u2014";
    if (!values.length) {
      communityRatingLabel.textContent = "Avaliação da Comunidade";
      communityRatingCount.textContent = "0 votos";
      return;
    }
    const average = values.reduce((sum, value) => sum + value, 0) / values.length;
    communityRatingValue.textContent = average.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    for (let index = 0; index < 5; index += 1) {
      const star = document.createElement("span");
      star.textContent = "★";
      star.style.setProperty("--star-fill", `${Math.max(0, Math.min(1, average - index)) * 100}%`);
      communityRatingStars.append(star);
    }
    communityRatingLabel.textContent = "Avaliação da Comunidade";
    communityRatingCount.textContent = `${values.length} ${values.length === 1 ? "voto" : "votos"}`;
  } catch (error) {
    console.error("Não foi possível carregar a média das avaliações:", error);
    communityRatingLabel.textContent = "Avaliação da Comunidade";
    communityRatingCount.textContent = "Votos indisponíveis";
    communityRatingStars.replaceChildren();
    communityRatingValue.textContent = "\u2014";
  }
}

async function refreshProfile(user) {
  const snapshot = await getDoc(doc(db, "users", user.uid));
  if (currentUser?.uid !== user.uid) return;
  profileData = snapshot.exists() ? snapshot.data() : null;
  renderActions();
  const savedRating = Number(profileData?.gameRatings?.[GAME_ID]);
  if (isValidRating(savedRating)) {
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
  button.addEventListener("click", (event) => {
    const rect = button.getBoundingClientRect();
    const halfStep = event.detail > 0 && event.clientX < rect.left + rect.width / 2 ? 0.5 : 0;
    void saveRating(Number(button.dataset.rating) - halfStep);
  });
}
function setRatingPreview(rating) {
  ratingButtons.forEach((button, index) => {
    const fill = Math.max(0, Math.min(1, rating - index));
    button.classList.toggle("preview-selected", fill === 1);
    button.classList.toggle("preview-half", fill > 0 && fill < 1);
  });
}

function clearRatingPreview() {
  for (const button of ratingButtons) {
    button.classList.remove("preview-selected", "preview-half");
  }
}

for (const button of ratingButtons) {
  button.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch" || button.disabled) return;
    const rect = button.getBoundingClientRect();
    const halfStep = event.clientX < rect.left + rect.width / 2 ? 0.5 : 0;
    setRatingPreview(Number(button.dataset.rating) - halfStep);
  });
}

document.querySelectorAll(".rating-stars").forEach((stars) => {
  stars.addEventListener("pointerleave", clearRatingPreview);
  stars.addEventListener("pointerup", clearRatingPreview);
});

void loadCommunityRating();
