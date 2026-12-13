# Ranking da Loner Games

## Arquivos

- `ranking.html`: página e navegação.
- `ranking.css`: estilos do placar.
- `ranking.js`: consulta os 100 maiores valores de XP.
- `leaderboard-data.js`: nível e sincronização segura dos campos públicos.

## Configuração manual do Firestore

No Firebase Console, abra **Firestore Database → Regras**, substitua as regras pelo bloco abaixo e clique em **Publicar**. Os documentos de perfil continuam privados; a coleção pública `leaderboard` contém somente nick, foto pública do Google e XP.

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
                            && request.resource.data.keys().hasAll(['nick', 'photoURL', 'xp', 'updatedAt'])
                            && request.resource.data.keys().hasOnly(['nick', 'photoURL', 'xp', 'updatedAt'])
                            && request.resource.data.nick is string
                            && request.resource.data.nick == get(/databases/$(database)/documents/users/$(userId)).data.nick
                            && request.resource.data.photoURL is string
                            && request.resource.data.photoURL.size() <= 2048
                            && request.resource.data.xp is int
                            && request.resource.data.xp == get(/databases/$(database)/documents/users/$(userId)).data.get('xp', 0)
                            && request.resource.data.updatedAt == request.time;

      allow delete: if false;
    }
  }
}
```

Cada usuário aparece no ranking depois que abre o perfil ou registra uma atividade com XP. Os e-mails não são publicados no placar.
