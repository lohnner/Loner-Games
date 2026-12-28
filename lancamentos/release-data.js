// Datas completas são removidas no dia seguinte ao lançamento.
// Jogos sem data exata não entram na home e aparecem no fim da página Lançamentos.
export const releases = [
  {
    id: "beautiful-light",
    title: "Beautiful Light",
    image: "../noticias/imagens/beautiful-light.jpg",
    gamePath: "games/games/beautiful-light.html",
    releaseDate: null,
    dateLabel: "Acesso antecipado previsto para o 3º trimestre de 2027 · data a confirmar",
    platforms: "PC"
  },
  {
    id: "back-4-blood-2",
    title: "Back 4 Blood 2",
    image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2411680/6ba12a972d1cba6c548321d53b4ca29acec4180b/header.jpg?t=1796962559",
    gamePath: "games/games/back-4-blood-2.html",
    releaseDate: "2027-05-27",
    dateLabel: "27 de maio de 2027",
    platforms: "PC, PlayStation 5 e Xbox Series X|S"
  },
  {
    id: "atomic-heart-the-cube",
    title: "Atomic Heart: The Cube",
    image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/3230430/79832148243732e804e2dda26509583e2206090c/header.jpg?t=1797438541",
    gamePath: "games/games/atomic-heart-the-cube.html",
    releaseDate: null,
    dateLabel: "Data não anunciada",
    platforms: "PC e consoles"
  }
];

export function getUpcomingReleases(now = new Date()) {
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  return releases
    .filter((release) => release.releaseDate && release.releaseDate >= today)
    .sort((a, b) => a.releaseDate.localeCompare(b.releaseDate) || a.title.localeCompare(b.title, "pt-BR"));
}

export function getReleaseListing(now = new Date()) {
  const upcoming = getUpcomingReleases(now);
  const undated = releases
    .filter((release) => !release.releaseDate)
    .sort((a, b) => a.title.localeCompare(b.title, "pt-BR"));
  return [...upcoming, ...undated];
}

export function scheduleReleaseRefresh() {
  const now = new Date();
  const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();
  setTimeout(() => location.reload(), Math.max(1000, nextMidnight - now.getTime() + 250));
}
