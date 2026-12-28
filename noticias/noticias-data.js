export const newsItems = [
  {
    href: "beautiful-light-teste-fechado.html",
    date: "2026-12-28",
    readTime: "1 min de leitura",
    category: "TERROR E EXTRAÇÃO",
    title: "Beautiful Light abre teste fechado na Steam",
    summary: "De 26 a 28 de dezembro, jogadores convidados podem explorar Ground Zero em trios, duplas ou sozinhos e até caçar operadores como uma anomalia.",
    image: "https://i.ytimg.com/vi/mMlx1rd4xDs/maxresdefault.jpg",
    imageAlt: "Miniatura do trailer oficial de gameplay da versão alfa de Beautiful Light"
  },
  {
    href: "raft-the-deep-expansion.html",
    date: "2026-12-18",
    readTime: "3 min de leitura",
    category: "SOBREVIVÊNCIA E AVENTURA",
    title: "Raft receberá sua primeira expansão: The Deep",
    summary: "A Redbeet Interactive revelou uma aventura subaquática com sino de mergulho, ruínas submersas e puzzles; a chegada está prevista para o início de 2027.",
    image: "imagens/raft-the-deep-expansion.png",
    imageAlt: "Arte de Raft: The Deep com uma cabine de mergulho e o logotipo da expansão em uma paisagem subaquática"
  },
  {
    href: "digimon-world-reloaded.html",
    date: "2026-12-18",
    readTime: "3 min de leitura",
    category: "FÃ-GAME E RPG",
    title: "Digimon World: Reloaded moderniza o clássico de PS1",
    summary: "Remaster não oficial feito por fã promete gráficos refeitos, novos sistemas de progressão e modos Classic e Reloaded.",
    image: "imagens/digimon-world-reloaded-wallpaper.png",
    imageAlt: "Wallpaper de Digimon World: Reloaded com a Ilha Arquivo e dois personagens diante do logotipo"
  },
  {
    href: "squadron-42-data-lancamento.html",
    date: "2026-12-17",
    readTime: "3 min de leitura",
    category: "FICÇÃO CIENTÍFICA",
    title: "Squadron 42 chega em 30 de junho de 2027",
    summary: "Cloud Imperium Games confirma a data da campanha solo no universo de Star Citizen, para PC via Steam e RSI Platform.",
    image: "https://img.youtube.com/vi/D2PJzlonUYw/maxresdefault.jpg",
    imageAlt: "Imagem do trailer oficial de data de lançamento de Squadron 42"
  },
  {
    href: "crossfire-xenobot.html",
    date: "2026-12-16",
    readTime: "4 min de leitura",
    category: "AÇÃO E AVENTURA",
    title: "Crossfire revela ameaça Xenobot em novo trailer",
    summary: "Vídeo apresenta soldados sem memória, enquanto entrevistas recentes detalham furtividade, Adaptive Cover e os cenários.",
    image: "https://img.youtube.com/vi/QFG_j2TTX_0/maxresdefault.jpg",
    imageAlt: "Layla e Cross no trailer Xenobot Affliction de Crossfire"
  }
];

// Seleção editorial manual da home. Atualize somente quando o usuário pedir.
export const featuredNewsHref = "beautiful-light-teste-fechado.html";
export const homeNewsHrefs = [
  "crossfire-xenobot.html",
  "squadron-42-data-lancamento.html",
  "raft-the-deep-expansion.html"
];

export function getNewsInDateOrder() {
  return newsItems
    .map((item, order) => ({ ...item, order }))
    .sort((left, right) => right.date.localeCompare(left.date) || left.order - right.order);
}
