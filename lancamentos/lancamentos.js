import { getReleaseListing, scheduleReleaseRefresh } from "./release-data.js?v=7";

const container = document.querySelector("#releases-grid");
if (container) {
  const upcoming = getReleaseListing();
  container.replaceChildren();
  for (const release of upcoming) {
    const card = document.createElement("a");
    card.className = "game-card release-card";
    card.href = `../${release.gamePath}`;
    const art = document.createElement("div");
    art.className = "game-card-art";
    const image = document.createElement("img");
    image.src = new URL(release.image, import.meta.url).href;
    image.alt = release.imageAlt || `Arte oficial de ${release.title}`;
    image.loading = "lazy";
    art.append(image);
    const copy = document.createElement("div");
    copy.className = "game-card-copy";
    const title = document.createElement("h2");
    title.textContent = release.title;
    const details = document.createElement("p");
    details.className = "release-date";
    const platforms = document.createElement("span");
    platforms.textContent = `Lançamento · ${release.platforms}`;
    const date = release.releaseDate ? document.createElement("time") : document.createElement("span");
    if (release.releaseDate) date.dateTime = release.releaseDate;
    date.textContent = release.dateLabel;
    details.append(platforms, date);
    copy.append(title, details);
    card.append(art, copy);
    container.append(card);
  }
  if (!upcoming.length) {
    const empty = document.createElement("p");
    empty.className = "releases-empty";
    empty.textContent = "Não há lançamentos futuros cadastrados no momento.";
    container.append(empty);
  }
}
scheduleReleaseRefresh();
