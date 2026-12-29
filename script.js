if ("serviceWorker" in navigator && location.protocol === "https:") {
  navigator.serviceWorker.register(new URL("./sw.js", import.meta.url), {
    updateViaCache: "none"
  }).then((registration) => registration.update()).catch((error) => {
    console.warn("Não foi possível ativar a atualização automática do site:", error);
  });
}
