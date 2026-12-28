let assistantPromise;

export function ensureAssistant() {
  if (window.mbtechBot) return Promise.resolve(window.mbtechBot);

  assistantPromise ??= import('./assistant.js')
    .then(({ Assistant }) => {
      window.mbtechBot ??= new Assistant();
      return window.mbtechBot;
    })
    .catch((error) => {
      assistantPromise = null;
      console.warn('MBTECH assistant could not be loaded:', error);
      return null;
    });

  return assistantPromise;
}
