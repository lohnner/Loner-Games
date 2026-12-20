# Fluxo econômico para conteúdo da Loner Games

Use este guia para publicar conteúdo na Loner Games. Edite só os arquivos da tarefa e as dependências listadas aqui; reutilize modelos e componentes existentes em vez de recriar partes compartilhadas.

## Regras gerais

- Escreva em português do Brasil e preserve os componentes, classes, navegação e padrões do site.
- Pesquise fatos atuais em fontes confiáveis quando necessário. Não invente datas, plataformas, créditos ou declarações; omita dados desconhecidos e sinalize claramente datas não confirmadas.
- Use imagens com texto alternativo; inclua crédito/legenda quando aplicável. Preserve links relativos corretos e metadados `lang`, `description` e `site-root`.
- Não crie ferramentas temporárias para uma inclusão pontual. Não rode testes por padrão; revise os arquivos tocados e `git diff --check`.
- Sempre conclua o trabalho com commit e push para `origin main`, como autorizado pelo usuário. Se o push falhar, informe o motivo e não diga que foi publicado.
- Não altere lançamentos, avaliações ou outras áreas sem que o pedido inclua essa publicação ou que ela seja dependência direta da tarefa. As notícias exibidas na home são escolhas editoriais manuais em `noticias/noticias-data.js`; só altere a seleção quando o usuário pedir. A lista completa da página Notícias continua ordenada automaticamente por data.

## Criar notícia

1. Modelos: `noticias/dead-rising-wreckoning.html` para a matéria e `noticias/noticias-data.js` para os metadados dos cards. Preserve o cabeçalho, breadcrumb, título, linha editorial, corpo, resumo lateral e fontes do modelo.
2. Crie `noticias/<slug>.html` e adicione seu registro a `noticias/noticias-data.js`, com data, título, resumo, categoria, imagem/alt e duração de leitura coerentes com a matéria. A página Notícias é gerada dos registros e ordenada automaticamente da mais recente para a mais antiga. Na home, mantenha a notícia de destaque escolhida pela constante `featuredNewsHref` e as três matérias menores escolhidas pela lista `homeNewsHrefs`. Só altere essas escolhas quando o usuário pedir; elas não acompanham automaticamente as notícias mais recentes. A mesma notícia pode aparecer no destaque e na lista menor. Não edite os cards manualmente nas páginas.
3. Pesquise o anúncio e notícias atuais em fontes confiáveis. Separe fatos confirmados, previsão e informação desconhecida; cite fontes dentro da matéria e não transforme rumor em confirmação.
4. Para vídeo solicitado, incorpore o vídeo responsivamente na matéria com título acessível, legenda/crédito e link de abertura no serviço original. Reutilize `.article-video` em `noticias/noticia.css`; use thumbnail com alt no card.
5. Só altere `noticias/noticia.css` quando o componente precisar de estilo novo. As capas das matérias usam largura máxima de 450 px, centralizada e responsiva; mantenha esse padrão para novas páginas.

## Adicionar ou editar jogo

1. Modelos: ficha avaliável em `games/games/judas.html` e `games/games/judas.js`; fichas sem avaliação podem usar o HTML como referência sem criar integração de voto. Consulte `games/README.md` e `ranking/README.md`.
2. Crie `games/games/<slug>.html` e, para jogo avaliável, `games/games/<slug>.js`. Mantenha navegação, breadcrumb, avaliação, descrição, CTA para loja, fontes e ficha técnica conforme o modelo. Registre `lang`, `description` e `site-root` corretos.
3. Adicione card com imagem, alt e termos úteis em `data-search` a `games/games.html`. Atualize o total inicial de resultados se ele for fixo.
   - Se o título não couber em uma linha no card, use uma classe compacta específica e reduza apenas a fonte desse título até caber; mantenha os demais cards no tamanho padrão. Em telas estreitas, permita que o título quebre linha para preservar a leitura.
4. Para jogo avaliável, use o mesmo ID slug no HTML/JS, `perfil/game-catalog.js` e catálogo `ranking/ranking.js`. As regras genéricas de `gameVotes` aceitam slug; novo jogo não requer mudança de regras.
5. Atualize `games/README.md` com a ficha, integração de avaliação e dependências adicionadas.
6. Se o jogo ainda não foi lançado, inclua-o também em `lancamentos/release-data.js` para aparecer na página Lançamentos. Use `releaseDate: null` e sinalize que a data não foi confirmada quando só houver uma previsão; não invente um dia para o catálogo.
## Lançamentos e home

1. Datas, imagens, plataformas e cards vêm de `lancamentos/release-data.js`. Não edite os cards gerados em `index.html` ou `lancamentos/lancamentos.html`.
2. Use `releaseDate: "AAAA-MM-DD"` apenas para data confirmada; use `null` para data sem dia/mês confirmados. Jogos sem data completa não aparecem entre os próximos da home e ficam no fim da página Lançamentos, em ordem alfabética.
3. A home mostra automaticamente os três próximos jogos com data futura; ao passar a data, eles saem no dia seguinte. Ao alterar uma data, atualize somente o registro da fonte única e, se necessário, a ficha textual do jogo.
4. Ao adicionar uma página de jogo ainda não lançado, cadastre o mesmo jogo nesta fonte única para incluí-lo na página Lançamentos. Datas sem dia confirmado usam `releaseDate: null` e ficam no fim da lista.

## Avaliações e Firebase

- Para páginas avaliáveis, use o mesmo ID slug na página do jogo, `perfil/game-catalog.js`, `ranking/ranking.js` e `gameRatings`/`gameVotes`.
- As regras do Firebase são publicadas manualmente pelo usuário: não afirme que foram publicadas. Se for indispensável mudar as regras, forneça o bloco completo atualizado no final da resposta e diga para colá-lo no Firestore.

## O que pedir ao usuário

- Notícia: normalmente basta o tema ou anúncio; o título, slug, resumo e estrutura podem ser derivados e os fatos pesquisados.
- Jogo: normalmente basta o nome ou link. Pesquise fontes públicas para descrição, imagem, plataformas, estúdio e lançamento.
- Só pergunte quando faltar uma escolha pessoal ou informação que não possa ser inferida com segurança.
