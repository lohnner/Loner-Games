# Ranking da Loner Games

## Arquivos

- `ranking.html`: página com abas Games e Usuários; Games abre primeiro.
- `ranking.css`: estilos do placar.
- `ranking.js`: calcula a média das avaliações dos games e consulta os 100 maiores valores de XP.
- `leaderboard-data.js`: nível e sincronização segura dos campos públicos.

## Configuração manual do Firestore

No Firebase Console, abra **Firestore Database → Regras**, substitua as regras pelo bloco abaixo e clique em **Publicar**. Os documentos `users` continuam privados; a coleção pública `leaderboard` contém nick, foto pública do Google, XP e IDs de até três jogos favoritos para montar os perfis públicos. A coleção `gameVotes` publica apenas o identificador do jogo, o UID do Firebase e a nota (1 a 5), para calcular médias e exibir avaliações; não publique e-mail ou nick nela.

```javascript
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write: if request.auth != null
                         && request.auth.uid == userId;
    }

    match /leaderboard/{userId} {
      allow read: if true;

      allow create, update: if request.auth != null
                            && request.auth.uid == userId
                            && request.resource.data.keys().hasAll(['nick', 'photoURL', 'xp', 'favoriteGameIds', 'updatedAt'])
                            && request.resource.data.keys().hasOnly(['nick', 'photoURL', 'xp', 'favoriteGameIds', 'updatedAt'])
                            && request.resource.data.nick is string
                            && request.resource.data.nick == get(/databases/$(database)/documents/users/$(userId)).data.nick
                            && request.resource.data.photoURL is string
                            && request.resource.data.photoURL.size() <= 2048
                            && request.resource.data.xp is int
                            && request.resource.data.xp == get(/databases/$(database)/documents/users/$(userId)).data.get('xp', 0)
                            && request.resource.data.favoriteGameIds is list
                            && request.resource.data.favoriteGameIds.size() <= 3
                            && request.resource.data.favoriteGameIds == get(/databases/$(database)/documents/users/$(userId)).data.get('favoriteGameIds', [])
                            && request.resource.data.updatedAt == request.time;

      allow delete: if false;
    }

    match /gameVotes/{voteId} {
      allow read: if true;

      allow create, update: if request.auth != null
                            && request.resource.data.keys().hasAll(['gameId', 'uid', 'rating', 'updatedAt'])
                            && request.resource.data.keys().hasOnly(['gameId', 'uid', 'rating', 'updatedAt'])
                            && request.resource.data.uid == request.auth.uid
                            && request.resource.data.gameId is string
                            && request.resource.data.gameId in ['the-last-of-us-part-i', 'rob-run', 'exodus', 'tomb-raider-legacy-of-atlantis', 'back-4-blood-2', 'judas', 'stranger-than-heaven']
                            && request.resource.data.rating is int
                            && request.resource.data.rating >= 1
                            && request.resource.data.rating <= 5
                            && request.resource.data.updatedAt == request.time
                            && getAfter(/databases/$(database)/documents/users/$(request.auth.uid)).data.gameRatings[request.resource.data.gameId] == request.resource.data.rating;

      allow delete: if false;
    }
  }
}
```

Cada usuário aparece no ranking depois que abre o perfil ou registra uma atividade com XP. Os e-mails não são publicados no placar. As médias dos jogos são calculadas a partir dos votos públicos. Ao adicionar outro jogo com avaliações, inclua o ID dele na lista `gameId` da regra antes de habilitar os votos. Para EXODUS, use o ID `exodus`; para Tomb Raider: Legacy of Atlantis, use `tomb-raider-legacy-of-atlantis`; para Back 4 Blood 2, use `back-4-blood-2`.
