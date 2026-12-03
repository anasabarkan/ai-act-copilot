/* Page affichée pour une adresse inconnue. */
import { esc, tx, icone } from "../noyau.js";

export default {
  titre: () => tx("Page introuvable", "Page not found"),
  rendre(el) {
    el.innerHTML = `<div class="page etroite"><div class="vide">
      <div class="vide-icone">${icone("recherche", "s20")}</div>
      <h3>${esc(tx("Cette page n'existe pas", "This page does not exist"))}</h3>
      <p>${esc(tx("Le lien est peut-être incomplet. Utilisez la recherche (Ctrl K) ou revenez au tableau de bord.", "The link may be incomplete. Use search (Ctrl K) or go back to the dashboard."))}</p>
      <div class="page-actions"><a class="btn btn-primaire" href="/tableau-de-bord" data-lien>${esc(tx("Tableau de bord", "Dashboard"))}</a>
      <a class="btn" href="/" data-lien>Copilot</a></div></div></div>`;
  },
};
