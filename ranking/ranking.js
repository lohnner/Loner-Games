import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";
import { collection, doc, getDoc, getDocs, limit, orderBy, query } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";
import { auth, db } from "../perfil/firebase.js?v=2";
import { levelForXp, syncLeaderboardEntry } from "./leaderboard-data.js?v=2";

const list = document.querySelector("#ranking-list");
const status = document.querySelector("#ranking-status");
const empty = document.querySelector("#ranking-empty");
const gameList = document.querySelector("#games-ranking-list");
const gameStatus = document.querySelector("#games-ranking-status");
const gameEmpty = document.querySelector("#games-ranking-empty");
const gameCatalog = [
  {
    id: "beautiful-light",
    title: "Beautiful Light",
    image: "../noticias/imagens/beautiful-light.jpg",
    href: "../games/games/beautiful-light.html"
  },
  {
    id: "the-last-of-us-part-i",
    title: "The Last of Us Part I",
    image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1888930/header.jpg?t=1750959031",
    href: "../games/games/the-last-of-us-part-i.html"
  },
  {
    id: "rob-run",
    title: "ROB RUN",
    image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/4262460/db8e0cf43c9475b96fb9446b4908de79fcb9f619/header.jpg?t=1795595062",
    href: "../games/games/rob-run.html"
  },
  {
    id: "exodus",
    title: "EXODUS",
    image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/3230960/c7daff445142b7d24677b2e962bd84314da0b813/header.jpg?t=1797018902",
    href: "../games/games/exodus.html"
  },
  {
    id: "tomb-raider-legacy-of-atlantis",
    title: "Tomb Raider: Legacy of Atlantis",
    image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/3558670/d0d4229807e9bd939c2374cb94a1264aa1386398/header.jpg?t=1797006732",
    href: "../games/games/tomb-raider-legacy-of-atlantis.html"
  },
  {
    id: "back-4-blood-2",
    title: "Back 4 Blood 2",
    image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2411680/6ba12a972d1cba6c548321d53b4ca29acec4180b/header.jpg?t=1796962559",
    href: "../games/games/back-4-blood-2.html"
  },
  {
    id: "stranger-than-heaven",
    title: "STRANGER THAN HEAVEN",
    image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/4260840/3e40b76faf9a3eafb4397dd51308eb2e48ac3660/header.jpg?t=1796997504",
    href: "../games/games/stranger-than-heaven.html"
  },
  {
    id: "league-of-legends",
    title: "League of Legends",
    image: "../games/images/league-of-legends.png",
    href: "../games/games/league-of-legends.html"
  },
  {
    id: "judas",
    title: "Judas",
    image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/388860/93e7815cd551e5e796310ae2a8c6efd980b463dc/header.jpg?t=1796959613",
    href: "../games/games/judas.html"
  },
  {
    id: "ravenswatch",
    title: "Ravenswatch",
    image: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2071280/header.jpg?t=1792157123",
    href: "../games/games/ravenswatch.html"
  },
  {
    id: "borderlands",
    title: "Borderlands",
    image: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/729040/header.jpg?t=1795638510",
    href: "../games/games/borderlands.html"
  },
  {
    id: "borderlands-2",
    title: "Borderlands 2",
    image: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/49520/header.jpg?t=1795638461",
    href: "../games/games/borderlands-2.html"
  },
  {
    id: "borderlands-3",
    title: "Borderlands 3",
    image: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/397540/header.jpg?t=1795638441",
    href: "../games/games/borderlands-3.html"
  },
  {
    id: "borderlands-4",
    title: "Borderlands 4",
    image: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1285190/986a88d1b0e1420b00183def2a7034508353afa3/header.jpg?t=1795638417",
    href: "../games/games/borderlands-4.html"
  },
  {
    id: "mortal-kombat-1",
    title: "Mortal Kombat 1",
    image: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1971870/header.jpg?t=1778795130",
    href: "../games/games/mortal-kombat-1.html"
  },
  {
    id: "alan-wake",
    title: "Alan Wake",
    image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/108710/9c1728f937c2a7e632b447b02e442f6a5d88515c/header.jpg?t=1769717716",
    href: "../games/games/alan-wake.html"
  },
  {
    id: "arc-raiders",
    title: "ARC Raiders",
    image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1808500/11ddff01a57313a3cc3fa0b74dc78a13b3a3fce1/header_alt_assets_11.jpg?t=1796894673",
    href: "../games/games/arc-raiders.html"
  },
  {
    id: "world-of-warcraft-forever",
    title: "World of Warcraft: Forever",
    image: "../games/images/wow-forever.png",
    href: "../games/games/world-of-warcraft-forever.html"
  },
  {
    id: "world-war-z",
    title: "World War Z",
    image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/699130/b35277055fbb7e07c26c5e31e4398684c6461d53/header.jpg?t=1794590968",
    href: "../games/games/world-war-z.html"
  },
  {
    id: "star-wars-outlaws",
    title: "Star Wars Outlaws",
    image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2842040/header.jpg?t=1773407100",
    href: "../games/games/star-wars-outlaws.html"
  },
  {
    id: "warhammer-40000-darktide",
    title: "Warhammer 40,000: Darktide",
    image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1361210/f07ebcb73a34112ac61c54608b1f1ded7e45eb8a/header.jpg?t=1794566003",
    href: "../games/games/warhammer-40000-darktide.html"
  },
  {
    id: "metro-2039",
    title: "METRO 2039",
    image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2590240/6998fb70f896b0f155061de0b472a8262bd06ef9/header.jpg?t=1796980775",
    href: "../games/games/metro-2039.html"
  },
  {
    id: "assassins-creed-shadows",
    title: "Assassin’s Creed Shadows",
    image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/3159330/header.jpg?t=1792778493",
    href: "../games/games/assassins-creed-shadows.html"
  },
  {
    id: "squadron-42",
    title: "Squadron 42",
    image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/4045720/bb659b93138f2881c155b84c8896463acc041e9f/header.jpg?t=1797446964",
    href: "../games/games/squadron-42.html"
  },
  {
    id: "subnautica",
    title: "Subnautica",
    image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/264710/header.jpg?t=1797241335",
    href: "../games/games/subnautica.html"
  },
  {
    id: "atomic-heart-the-cube",
    title: "Atomic Heart: The CUBE",
    image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/3230430/79832148243732e804e2dda26509583e2206090c/header.jpg?t=1797438541",
    href: "../games/games/atomic-heart-the-cube.html"
  },
  {
    id: "detroit-become-human",
    title: "Detroit: Become Human",
    image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1222140/header.jpg?t=1667468479",
    href: "../games/games/detroit-become-human.html"
  },
  {
    id: "path-of-exile-2",
    title: "Path of Exile 2",
    image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2694490/4de5b38ea6defe96eb537cc99c001075aefd94a3/header.jpg?t=1797031047",
    href: "../games/games/path-of-exile-2.html"
  },
  {
    id: "gta-v",
    title: "GTA V",
    image: "https://i.imgur.com/JWC8fyU.png",
    href: "../games/games/gta-v.html"
  },
  {
    id: "crossfire",
    title: "Crossfire",
    image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/4687500/34be6a0dca64984114ef8094a8cb33c9e5fea53f/header.jpg?t=1797091934",
    href: "../games/games/crossfire.html"
  },
  {
    id: "until-dawn-2",
    title: "Until Dawn 2",
    image: "../games/images/until-dawn-2.jpg",
    href: "../games/games/until-dawn-2.html"
  },
  {
    id: "fable",
    title: "Fable",
    image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2769570/d2ffd7e15a91f3e5485601d3d876988ba3a859d7/header.jpg?t=1796847027",
    href: "../games/games/fable.html"
  },
  {
    id: "path-of-exile",
    title: "Path of Exile",
    image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/238960/19a8acaddb5659ef3c1c91e5d6beb89abf10718d/header.jpg?t=1794430224",
    href: "../games/games/path-of-exile.html"
  },
  {
    id: "sea-of-thieves",
    title: "Sea of Thieves",
    image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1172620/579c6d544424019a032f4add98e8f923925c1cef/header.jpg?t=1793617680",
    href: "../games/games/sea-of-thieves.html"
  },
  {
    id: "god-of-war-laufey",
    title: "God of War Laufey",
    image: "../games/images/god-of-war-laufey.png",
    href: "../games/games/god-of-war-laufey.html"
  },
  {
    id: "spyro-a-realm-beyond",
    title: "Spyro: A Realm Beyond",
    image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/4245560/d2cee0772014e74c490a964cb2f22c1012adf9a2/header.jpg?t=1797383033",
    href: "../games/games/spyro-a-realm-beyond.html"
  },
  {
    id: "call-of-duty-modern-warfare-4",
    title: "Call of Duty®: Modern Warfare® 4",
    image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/4435490/0c492be3204835d71e8b454b6eb1817f8ff68c0d/header.jpg?t=1797360964",
    href: "../games/games/call-of-duty-modern-warfare-4.html"
  },
  {
    id: "remnant-ii",
    title: "Remnant II",
    image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1282100/header.jpg?t=1764659459",
    href: "../games/games/remnant-ii.html"
  },
  {
    id: "grounded",
    title: "Grounded",
    image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/962130/header.jpg?t=1768264530",
    href: "../games/games/grounded.html"
  },
  {
    id: "grounded-2",
    title: "Grounded 2",
    image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2661300/91c758b9591805d15b26d9fa185a8b9ebab0a334/header.jpg?t=1792539149",
    href: "../games/games/grounded-2.html"
  },
  {
    id: "forza-horizon-6",
    title: "Forza Horizon 6",
    image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2483190/4b9a052f98890bffe6af6ae6b60eab8e382a49b5/header_alt_assets_7.jpg?t=1797379308",
    href: "../games/games/forza-horizon-6.html"
  },
  {
    id: "dying-light-2-stay-human",
    title: "Dying Light 2 Stay Human",
    image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/534380/header.jpg?t=1797615303",
    href: "../games/games/dying-light-2-stay-human.html"
  },
  {
    id: "warhammer-40000-space-marine-2",
    title: "Warhammer 40,000: Space Marine 2",
    image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2183900/header.jpg?t=1796377677",
    href: "../games/games/warhammer-40000-space-marine-2.html"
  },
  {
    id: "gang-of-frogs",
    title: "Gang of Frogs",
    image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/3081510/b08c37eb73780171d83fd4f2dbd5d5d1153bc052/header.jpg?t=1797602314",
    href: "../games/games/gang-of-frogs.html"
  },
  {
    id: "007-first-light",
    title: "007 First Light",
    image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/3768760/02b4d5a10e71ab41ed0258064800f9414852e90d/header_alt_assets_6.jpg?t=1796919836",
    href: "../games/games/007-first-light.html"
  },
  {
    id: "raft",
    title: "Raft",
    image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/648800/header.jpg?t=1727184011",
    href: "../games/games/raft.html"
  },
];

function renderGameRanking(voteGroups) {
  const entries = gameCatalog.map((game) => {
    const ratings = voteGroups.get(game.id) || [];
    return {
      ...game,
      votes: ratings.length,
      average: ratings.length ? ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length : 0
    };
  }).sort((left, right) => right.average - left.average
    || right.votes - left.votes
    || left.title.localeCompare(right.title, "pt-BR"));

  gameList.replaceChildren();
  gameEmpty.hidden = entries.length > 0;

  entries.forEach((game, index) => {
    const row = document.createElement("li");
    row.className = "game-ranking-row";
    const place = document.createElement("span");
    place.className = "ranking-place";
    place.textContent = `#${index + 1}`;
    const link = document.createElement("a");
    link.className = "game-ranking-cover";
    link.href = game.href;
    const image = document.createElement("img");
    image.src = game.image;
    image.alt = `Capa de ${game.title}`;
    image.loading = "lazy";
    link.append(image);

    const info = document.createElement("a");
    info.className = "game-ranking-info";
    info.href = game.href;
    const title = document.createElement("strong");
    title.textContent = game.title;
    const detail = document.createElement("span");
    detail.textContent = game.votes ? `${game.votes} ${game.votes === 1 ? "voto" : "votos"}` : "Ainda sem votos";
    info.append(title, detail);

    const score = document.createElement("div");
    score.className = "game-ranking-score";
    const average = document.createElement("strong");
    average.textContent = game.votes
      ? `${game.average.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} / 5`
      : "— / 5";
    const stars = document.createElement("span");
    stars.className = "game-ranking-stars";
    stars.setAttribute("aria-label", game.votes ? `Média ${game.average.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} de 5` : "Sem votos");
    for (let starIndex = 0; starIndex < 5; starIndex += 1) {
      const star = document.createElement("span");
      star.textContent = "★";
      star.style.setProperty("--star-fill", `${Math.max(0, Math.min(1, game.average - starIndex)) * 100}%`);
      stars.append(star);
    }
    score.append(average, stars);
    row.append(place, link, info, score);
    gameList.append(row);
  });
}

async function loadGameRanking() {
  gameStatus.textContent = "Carregando o ranking de games…";
  try {
    const votes = await getDocs(collection(db, "gameVotes"));
    const groups = new Map();
    for (const voteDoc of votes.docs) {
      const vote = voteDoc.data();
      if (!gameCatalog.some((game) => game.id === vote.gameId)) continue;
      const rating = Number(vote.rating);
      if (!Number.isFinite(rating) || rating < 0.5 || rating > 5 || !Number.isInteger(rating * 2)) continue;
      if (!groups.has(vote.gameId)) groups.set(vote.gameId, []);
      groups.get(vote.gameId).push(rating);
    }
    renderGameRanking(groups);
    gameStatus.textContent = "";
  } catch (error) {
    console.error(error);
    gameStatus.textContent = "Não foi possível carregar as notas. Confira as regras do Firestore para gameVotes.";
  }
}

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

    const userLink = document.createElement("a");
    userLink.className = "ranking-user-link";
    userLink.href = `../perfil/usuario.html?uid=${encodeURIComponent(player.id)}`;
    userLink.setAttribute("aria-label", `Ver perfil de ${player.nick || "usuário"}`);
    userLink.append(avatar);

    const info = document.createElement("span");
    info.className = "ranking-player";
    const nick = document.createElement("strong");
    nick.textContent = player.nick || "Usuário";
    const level = document.createElement("span");
    level.textContent = `Nível ${levelForXp(player.xp)}`;
    info.append(nick, level);
    userLink.append(info);

    const xp = document.createElement("strong");
    xp.className = "ranking-xp";
    xp.textContent = `${Math.max(0, Number(player.xp) || 0).toLocaleString("pt-BR")} XP`;

    row.append(place, userLink, xp);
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

for (const tab of document.querySelectorAll("[data-ranking-tab]")) {
  tab.addEventListener("click", () => {
    const selected = tab.dataset.rankingTab;
    for (const button of document.querySelectorAll("[data-ranking-tab]")) {
      const active = button === tab;
      button.classList.toggle("active", active);
      button.setAttribute("aria-selected", String(active));
      button.tabIndex = active ? 0 : -1;
    }
    document.querySelector("#games-panel").hidden = selected !== "games";
    document.querySelector("#users-panel").hidden = selected !== "users";
  });
}

void loadGameRanking();
