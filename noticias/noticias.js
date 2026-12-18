import { featuredNewsHref, getNewsInDateOrder, homeNewsHrefs } from "./noticias-data.js?v=5";

const newsItems = getNewsInDateOrder();

function formatDate(date) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric"
  }).format(new Date(`${date}T12:00:00`));
}

function makeImage(item, className) {
  const wrapper = document.createElement("div");
  wrapper.className = className;
  const image = document.createElement("img");
  image.src = new URL(item.image, import.meta.url).href;
  image.alt = item.imageAlt;
  image.loading = "lazy";
  wrapper.append(image);
  return wrapper;
}

function renderNewsList(container) {
  container.replaceChildren();
  for (const item of newsItems) {
    const card = document.createElement("a");
    card.className = "news-card";
    card.href = item.href;
    card.append(makeImage(item, "news-card-image"));

    const copy = document.createElement("div");
    copy.className = "news-card-copy";
    const date = document.createElement("p");
    date.className = "news-date";
    const time = document.createElement("time");
    time.dateTime = item.date;
    time.textContent = formatDate(item.date).toLocaleUpperCase("pt-BR");
    const separator = document.createElement("span");
    separator.textContent = "•";
    date.append(time, separator, document.createTextNode(item.readTime.toLocaleUpperCase("pt-BR")));

    const title = document.createElement("h2");
    title.textContent = item.title;
    const summary = document.createElement("p");
    summary.textContent = item.summary;
    const read = document.createElement("span");
    read.className = "news-read";
    read.append(document.createTextNode("Ler notícia "));
    const arrow = document.createElement("span");
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = "→";
    read.append(arrow);
    copy.append(date, title, summary, read);
    card.append(copy);
    container.append(card);
  }
}

function renderFeaturedNews(container, item) {
  container.replaceChildren();
  if (!item) return;

  const card = document.createElement("a");
  card.className = "news-card";
  card.href = `noticias/${item.href}`;
  card.append(makeImage(item, "news-card-image"));

  const copy = document.createElement("div");
  copy.className = "news-card-copy";
  const date = document.createElement("p");
  date.className = "news-date";
  const time = document.createElement("time");
  time.dateTime = item.date;
  time.textContent = formatDate(item.date).toLocaleUpperCase("pt-BR");
  const separator = document.createElement("span");
  separator.textContent = "•";
  date.append(time, separator, document.createTextNode(item.readTime.toLocaleUpperCase("pt-BR")));

  const title = document.createElement("h3");
  title.textContent = item.title;
  const summary = document.createElement("p");
  summary.textContent = item.summary;
  const read = document.createElement("span");
  read.className = "news-read";
  read.append(document.createTextNode("Ler notícia "));
  const arrow = document.createElement("span");
  arrow.setAttribute("aria-hidden", "true");
  arrow.textContent = "→";
  read.append(arrow);
  copy.append(date, title, summary, read);
  card.append(copy);
  container.append(card);
}

function renderHomeNews(container) {
  container.replaceChildren();
  for (const href of homeNewsHrefs) {
    const item = newsItems.find((newsItem) => newsItem.href === href);
    if (!item) continue;
    const card = document.createElement("a");
    card.className = "home-release-card";
    card.href = `noticias/${item.href}`;
    card.append(makeImage(item, "home-release-art"));

    const copy = document.createElement("div");
    copy.className = "home-release-copy";
    const title = document.createElement("h3");
    title.textContent = item.title;
    const dateRow = document.createElement("div");
    dateRow.className = "home-release-date";
    const category = document.createElement("span");
    category.textContent = `NOTÍCIAS · ${item.category}`;
    const time = document.createElement("time");
    time.dateTime = item.date;
    time.textContent = formatDate(item.date);
    dateRow.append(category, time);
    copy.append(title, dateRow);
    card.append(copy);
    container.append(card);
  }
}

const list = document.querySelector("#news-list");
if (list) renderNewsList(list);

const home = document.querySelector("#home-news-grid");
if (home) renderHomeNews(home);

const featured = document.querySelector("#home-feature-news");
if (featured) renderFeaturedNews(featured, newsItems.find((item) => item.href === featuredNewsHref));
