// Initializes Firebase & Analytics using the gitignored public/firebase-config.js.
// Safe to run locally even if firebase-config.js is absent or opened without a server.
if (window.location.protocol !== "file:") {
  try {
    const [{ initializeApp }, { getAnalytics, isSupported }, { firebaseConfig }] = await Promise.all([
      import("https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js"),
      import("https://www.gstatic.com/firebasejs/11.6.1/firebase-analytics.js"),
      import("./firebase-config.js"),
    ]);

    if (firebaseConfig && firebaseConfig.apiKey && firebaseConfig.projectId) {
      const app = initializeApp(firebaseConfig);
      if (await isSupported()) {
        getAnalytics(app);
      }
    }
  } catch (err) {
    console.warn("Firebase initialization skipped:", err?.message || err);
  }
}
