import { featuredNewsHref, getNewsInDateOrder, homeNewsHrefs } from "./noticias-data.js?v=6";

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

const newsList = document.querySelector("#news-list");
const newsPagination = document.querySelector("#news-pagination");
const newsPerPage = 10;
let currentNewsPage = 1;

function renderNewsList(container) {
  container.replaceChildren();
  const pageItems = newsItems.slice((currentNewsPage - 1) * newsPerPage, currentNewsPage * newsPerPage);
  for (const item of pageItems) {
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
  renderNewsPagination();
}

function renderNewsPagination() {
  if (!newsPagination) return;
  const totalPages = Math.ceil(newsItems.length / newsPerPage);
  newsPagination.replaceChildren();
  newsPagination.hidden = totalPages <= 1;
  if (totalPages <= 1) return;
  const addButton = (label, page, options = {}) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.dataset.page = String(page);
    button.setAttribute("aria-label", options.label);
    button.disabled = Boolean(options.disabled);
    if (options.current) button.setAttribute("aria-current", "page");
    newsPagination.append(button);
  };
  addButton("‹", currentNewsPage - 1, { label: "Página anterior", disabled: currentNewsPage === 1 });
  for (let page = 1; page <= totalPages; page += 1) {
    addButton(String(page), page, { label: `Página ${page}`, current: page === currentNewsPage });
  }
  addButton("›", currentNewsPage + 1, { label: "Próxima página", disabled: currentNewsPage === totalPages });
}

newsPagination?.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-page]");
  if (!button || button.disabled) return;
  currentNewsPage = Number(button.dataset.page);
  renderNewsList(newsList);
  document.querySelector(".news-list-heading").scrollIntoView({ block: "start", behavior: "smooth" });
});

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

if (newsList) renderNewsList(newsList);

const home = document.querySelector("#home-news-grid");
if (home) renderHomeNews(home);

const featured = document.querySelector("#home-feature-news");
if (featured) renderFeaturedNews(featured, newsItems.find((item) => item.href === featuredNewsHref));
