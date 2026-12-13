// Mode configuration : activé si l'URL contient le paramètre `config` (ex. http://localhost:5173/?config).
// Lu une seule fois au chargement du module : l'URL ne change pas pendant la session.
export const isConfigMode = new URLSearchParams(window.location.search).has("debug");
