# Fluxo econômico para conteúdo da Loner Games

Use este guia para criar notícias ou adicionar jogos. Edite só os arquivos da tarefa e as dependências listadas aqui; reutilize o modelo existente em vez de reler ou recriar partes compartilhadas.

## Regras gerais

- Escreva em português do Brasil e preserve os componentes, classes, navegação e padrões do site.
- Pesquise fatos atuais em fontes confiáveis quando necessário. Não invente datas, plataformas, créditos ou declarações; omita dados desconhecidos e sinalize claramente datas não confirmadas.
- Use URLs de imagem com texto alternativo e crédito quando aplicável. Mantenha links relativos corretos e metadados `lang`, `description` e `site-root`.
- Não crie ferramentas temporárias para uma inclusão pontual. Não rode testes por padrão; revise os arquivos tocados e `git diff --check`.
- Sempre conclua o trabalho com commit e push para `origin main`, como autorizado pelo usuário. Se o push falhar, informe o motivo e não diga que foi publicado.

## Criar notícia

1. Modelos: `noticias/dead-rising-wreckoning.html` para a matéria e `noticias/noticias.html` para o card. Abra `noticias/noticia.css` ou `noticias/noticias.css` só se precisar mudar estilos.
2. Crie `noticias/<slug>.html` e adicione o card em `noticias/noticias.html`, mantendo a ordem por data e preenchendo imagem, alt, título, resumo, data e link.
3. A home (`index.html`) tem uma notícia em destaque. Atualize-a somente quando o pedido também for para destacar a matéria na home.

## Adicionar jogo

1. Modelo de ficha avaliável: `games/games/judas.html` e `games/games/judas.js`. Para ficha sem votação, use o HTML como referência e não crie integração de voto. Consulte `games/README.md` e `ranking/README.md` para dependências.
2. Crie `games/games/<slug>.html` e, se houver avaliação, `games/games/<slug>.js`. Adicione o card em `games/games.html` com termos úteis em `data-search`.
3. Para jogo avaliável, atualize também `perfil/game-catalog.js` e o catálogo em `ranking/ranking.js`. As regras genéricas de `gameVotes` aceitam IDs no formato slug; novos jogos não exigem alteração de regras.
4. Regras do Firebase são publicadas manualmente pelo usuário: não afirme que as publicou. Se as regras precisarem mudar, inclua no final da resposta o bloco completo atualizado e diga para colá-lo no Firestore.
5. Datas e cards de lançamento têm fonte única em `lancamentos/release-data.js`; não edite os cards gerados em `index.html` ou `lancamentos/lancamentos.html`. Use `releaseDate: "AAAA-MM-DD"` para data confirmada. Use `null` quando não houver data: não aparece na home e fica após os datados, em ordem alfabética, na página Lançamentos.
6. A home mostra automaticamente os três próximos jogos com data futura. Ao passar a data, eles saem no dia seguinte. Ao adicionar/alterar uma data, atualize apenas o registro na fonte única.
7. Atualize `games/README.md` com os arquivos e dependências adicionados.

## O que pedir ao usuário

- Notícia: normalmente basta o tema ou anúncio; o título, slug, resumo e estrutura podem ser derivados e os fatos pesquisados.
- Jogo: normalmente basta o nome ou link. Pesquise fontes públicas para descrição, imagem, plataformas, estúdio e lançamento.
- Só pergunte quando faltar uma escolha pessoal ou informação que não possa ser inferida com segurança.
