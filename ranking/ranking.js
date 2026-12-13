import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";
import { collection, doc, getDoc, getDocs, limit, orderBy, query } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";
import { auth, db } from "../perfil/firebase.js?v=2";
import { levelForXp, syncLeaderboardEntry } from "./leaderboard-data.js?v=1";

const list = document.querySelector("#ranking-list");
const status = document.querySelector("#ranking-status");
const empty = document.querySelector("#ranking-empty");

function renderRanking(entries, currentUser) {
  list.replaceChildren();
  empty.hidden = entries.length > 0;

  entries.forEach((player, index) => {
    const row = document.createElement("li");
    row.className = "ranking-row";

    const place = document.createElement("span");
    place.className = "ranking-place";
    place.textContent = `#${index + 1}`;

    const avatar = document.createElement("span");
    avatar.className = "ranking-avatar";
    avatar.setAttribute("aria-hidden", "true");
    const initial = (player.nick || "?").trim().slice(0, 1).toLocaleUpperCase("pt-BR");
    avatar.textContent = initial;
    const headerPhoto = document.querySelector("#foto-usuario")?.src;
    const ownPhoto = currentUser && player.id === currentUser.uid
      ? (currentUser.photoURL || headerPhoto || player.photoURL)
      : player.photoURL;
    if (ownPhoto) {
      const photo = document.createElement("img");
      photo.className = "ranking-avatar-image";
      photo.src = ownPhoto;
      photo.alt = "";
      photo.loading = "lazy";
      photo.addEventListener("error", () => { photo.remove(); avatar.textContent = initial; }, { once: true });
      avatar.replaceChildren(photo);
    }

    const info = document.createElement("span");
    info.className = "ranking-player";
    const nick = document.createElement("strong");
    nick.textContent = player.nick || "Usuário";
    const level = document.createElement("span");
    level.textContent = `Nível ${levelForXp(player.xp)}`;
    info.append(nick, level);

    const xp = document.createElement("strong");
    xp.className = "ranking-xp";
    xp.textContent = `${Math.max(0, Number(player.xp) || 0).toLocaleString("pt-BR")} XP`;

    row.append(place, avatar, info, xp);
    list.append(row);
  });
}

async function loadRanking(user) {
  status.textContent = "Carregando o ranking…";
  empty.hidden = true;
  try {
    if (user) {
      const profile = await getDoc(doc(db, "users", user.uid));
      if (profile.exists() && profile.data().nick) {
        try {
          await syncLeaderboardEntry(db, user, profile.data());
        } catch (error) {
          console.warn("Não foi possível sincronizar sua posição:", error);
        }
      }
    }

    const rankingQuery = query(collection(db, "leaderboard"), orderBy("xp", "desc"), limit(100));
    const snapshot = await getDocs(rankingQuery);
    const entries = snapshot.docs.map((playerDoc) => ({ id: playerDoc.id, ...playerDoc.data() }));
    entries.sort((left, right) => (Number(right.xp) || 0) - (Number(left.xp) || 0)
      || String(left.nick || "").localeCompare(String(right.nick || ""), "pt-BR"));
    renderRanking(entries, user);
    status.textContent = "";
  } catch (error) {
    console.error(error);
    status.textContent = "Não foi possível carregar o ranking. Publique as regras do Firestore descritas em ranking/README.md.";
  }
}

onAuthStateChanged(auth, (user) => {
  void loadRanking(user);
});
