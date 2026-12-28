import { getReleaseListing, scheduleReleaseRefresh } from "./release-data.js?v=8";

const container = document.querySelector("#home-upcoming-grid");
if (container) {
  const upcoming = getReleaseListing().slice(0, 3);
  container.replaceChildren();
  for (const release of upcoming) {
    const card = document.createElement("a");
    card.className = "home-release-card";
    card.href = release.gamePath;
    const art = document.createElement("div");
    art.className = "home-release-art";
    const image = document.createElement("img");
    image.src = new URL(release.image, import.meta.url).href;
    image.alt = release.imageAlt || `Arte oficial de ${release.title}`;
    image.loading = "lazy";
    art.append(image);
    const copy = document.createElement("div");
    copy.className = "home-release-copy";
    const title = document.createElement("h3");
    if (release.id === "tomb-raider-legacy-of-atlantis") title.className = "home-release-title--compact";
    title.textContent = release.title;
    const date = document.createElement("div");
    date.className = "home-release-date";
    const platforms = document.createElement("span");
    platforms.textContent = `Lançamento · ${release.platforms}`;
    const label = document.createElement(release.releaseDate ? "time" : "strong");
    if (release.releaseDate) label.dateTime = release.releaseDate;
    label.textContent = release.dateLabel;
    date.append(platforms, label);
    copy.append(title, date);
    card.append(art, copy);
    container.append(card);
  }
}
scheduleReleaseRefresh();
