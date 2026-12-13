(() => {
  const key = "lonerGamesHeaderAccount";
  const read = () => {
    try { return JSON.parse(localStorage.getItem(key) || "null"); }
    catch { return null; }
  };
  const save = (user, nick) => {
    if (!user) return;
    const previous = read();
    const account = {
      uid: user.uid,
      nick: nick || (previous?.uid === user.uid ? previous.nick : "") || user.displayName || "Jogador",
      photoURL: user.photoURL || ""
    };
    try { localStorage.setItem(key, JSON.stringify(account)); } catch {}
    return account;
  };
  const clear = () => { try { localStorage.removeItem(key); } catch {} };
  window.LonerHeaderCache = { read, save, clear };

  const account = read();
  const userBox = document.querySelector("#conta-logada");
  const loginButton = document.querySelector("#entrar-google");
  const nick = document.querySelector("#nick-usuario");
  const avatar = document.querySelector("#foto-usuario");
  if (account && userBox && loginButton && nick && avatar) {
    nick.textContent = account.nick || "Jogador";
    if (account.photoURL) {
      avatar.src = account.photoURL;
      avatar.alt = `Foto de perfil de ${account.nick || "jogador"}`;
      avatar.hidden = false;
    }
    userBox.hidden = false;
    loginButton.hidden = true;
  }
})();
