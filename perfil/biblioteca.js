import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";
import { collection, doc, getDoc, getDocs, query, where } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";
import { auth, db } from "./firebase.js?v=3";
import { gameCatalog } from "./game-catalog.js?v=1";

const $ = (selector) => document.querySelector(selector);
const authMessage = $("#library-auth-message");
const content = $("#voted-library-content");
const searchInput = $("#voted-library-search");
const groupContainer = $("#voted-games-groups");
const countLabel = $("#voted-library-count");
const emptyMessage = $("#voted-library-empty");
const pagination = $("#voted-library-pagination");
const previousButton = $("#voted-page-prev");
const nextButton = $("#voted-page-next");
const pageLabel = $("#voted-page-label");
const pageSize = 50;

let allVotes = [];
let currentPage = 1;

function voteTime(value) {
  if (typeof value?.toMillis === "function") return value.toMillis();
  if (typeof value === "number") return value;
  return 0;
}

async function loadVotes(uid, profile) {
  const votesByGame = new Map();
  const snapshots = await getDocs(query(collection(db, "gameVotes"), where("uid", "==", uid)));
  for (const snapshot of snapshots.docs) {
    const vote = snapshot.data();
    const rating = Number(vote.rating);
    if (!gameCatalog.some((game) => game.id === vote.gameId) || !Number.isFinite(rating) || rating < 0.5 || rating > 5 || !Number.isInteger(rating * 2)) continue;
    votesByGame.set(vote.gameId, { gameId: vote.gameId, rating, votedAt: voteTime(vote.updatedAt) });
  }

  // Perfil guarda a avaliação mais recente e serve de fallback para votos antigos.
  for (const [gameId, rawRating] of Object.entries(profile.gameRatings || {})) {
    const rating = Number(rawRating);
    if (!gameCatalog.some((game) => game.id === gameId) || !Number.isFinite(rating) || rating < 0.5 || rating > 5 || !Number.isInteger(rating * 2)) continue;
    if (!votesByGame.has(gameId)) {
      votesByGame.set(gameId, {
        gameId,
        rating,
        votedAt: Number(profile.gameRatingDates?.[gameId]) || 0
      });
    }
  }

  return [...votesByGame.values()].sort((a, b) => b.votedAt - a.votedAt
    || gameCatalog.findIndex((game) => game.id === a.gameId) - gameCatalog.findIndex((game) => game.id === b.gameId));
}

function createVoteRow(vote) {
  const game = gameCatalog.find((item) => item.id === vote.gameId);
  const row = document.createElement("article");
  row.className = "voted-library-row";
  const link = document.createElement("a");
  link.className = "voted-library-game";
  link.href = game.href;
  const image = document.createElement("img");
  image.src = game.image;
  image.alt = `Capa de ${game.title}`;
  image.loading = "lazy";
  const title = document.createElement("strong");
  title.textContent = game.title;
  link.append(image, title);
  const rating = document.createElement("div");
  rating.className = "voted-library-rating";
  const stars = document.createElement("span");
  stars.setAttribute("aria-label", `${vote.rating} de 5 estrelas`);
  const wholeStars = Math.floor(vote.rating);
  stars.textContent = `${"★".repeat(wholeStars)}${vote.rating % 1 ? "½" : ""}${"☆".repeat(5 - Math.ceil(vote.rating))}`;
  const score = document.createElement("strong");
  score.textContent = `${vote.rating.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} / 5`;
  rating.append(stars, score);
  row.append(link, rating);
  return row;
}

function render() {
  const term = searchInput.value.trim().toLocaleLowerCase("pt-BR");
  const filtered = allVotes.filter((vote) => gameCatalog.find((game) => game.id === vote.gameId)?.title.toLocaleLowerCase("pt-BR").includes(term));
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  currentPage = Math.min(currentPage, pageCount);
  const start = (currentPage - 1) * pageSize;
  const pageItems = filtered.slice(start, start + pageSize);
  const groups = new Map(Array.from({ length: 10 }, (_, index) => 5 - index * 0.5).map((rating) => [rating, []]));
  for (const vote of pageItems) groups.get(vote.rating)?.push(vote);

  groupContainer.replaceChildren();
  for (const [rating, votes] of groups) {
    if (!votes.length) continue;
    const section = document.createElement("section");
    section.className = "voted-library-group";
    const heading = document.createElement("h2");
    heading.textContent = `${rating.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} ${rating === 1 ? "estrela" : "estrelas"}`;
    const list = document.createElement("div");
    list.className = "voted-library-list";
    for (const vote of votes) list.append(createVoteRow(vote));
    section.append(heading, list);
    groupContainer.append(section);
  }

  countLabel.textContent = `${filtered.length} ${filtered.length === 1 ? "jogo avaliado" : "jogos avaliados"}`;
  emptyMessage.hidden = filtered.length > 0;
  emptyMessage.textContent = allVotes.length ? "Nenhum jogo corresponde à sua pesquisa." : "Você ainda não avaliou nenhum jogo.";
  pagination.hidden = filtered.length <= pageSize;
  previousButton.disabled = currentPage <= 1;
  nextButton.disabled = currentPage >= pageCount;
  pageLabel.textContent = `Página ${currentPage} de ${pageCount}`;
}

onAuthStateChanged(auth, async (user) => {
  content.hidden = true;
  authMessage.hidden = Boolean(user);
  if (!user) return;
  countLabel.textContent = "Carregando seus votos…";
  content.hidden = false;
  try {
    const profileSnapshot = await getDoc(doc(db, "users", user.uid));
    allVotes = await loadVotes(user.uid, profileSnapshot.exists() ? profileSnapshot.data() : {});
    render();
  } catch (error) {
    console.error("Não foi possível carregar a biblioteca de votos:", error);
    countLabel.textContent = "";
    groupContainer.replaceChildren();
    emptyMessage.textContent = "Não foi possível carregar seus votos. Confira as regras do Firestore e tente novamente.";
    emptyMessage.hidden = false;
    pagination.hidden = true;
  }
});

searchInput.addEventListener("input", () => { currentPage = 1; render(); });
previousButton.addEventListener("click", () => { currentPage -= 1; render(); });
nextButton.addEventListener("click", () => { currentPage += 1; render(); });
