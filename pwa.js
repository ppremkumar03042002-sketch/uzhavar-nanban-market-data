// Uzhavar Nanban PWA setup
(() => {
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", async () => {
      try {
        const registration = await navigator.serviceWorker.register("/service-worker.js", {
          scope: "/",
          updateViaCache: "none"
        });
        // Ask the browser to check for a newer app version.
        registration.update().catch(() => {});
      } catch (error) {
        console.error("Uzhavar Nanban service worker registration failed:", error);
      }
    });
  }

  let installPrompt = null;
  const installButton = document.getElementById("installAppBtn");

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    installPrompt = event;
    if (installButton) installButton.hidden = false;
  });

  installButton?.addEventListener("click", async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    await installPrompt.userChoice;
    installPrompt = null;
    installButton.hidden = true;
  });

  window.addEventListener("appinstalled", () => {
    if (installButton) installButton.hidden = true;
    installPrompt = null;
  });
})();
