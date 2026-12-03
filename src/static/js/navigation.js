/* Structure de navigation de l'application, partagée par la barre latérale et la palette. */
import { tx } from "./noyau.js";

export const GROUPES_NAV = () => [
  { titre: tx("Conformité", "Compliance"), pages: [
    { id: "tableau", href: "/tableau-de-bord", icone: "tableau", nom: tx("Tableau de bord", "Dashboard") },
    { id: "copilot", href: "/", icone: "etincelle", nom: "Copilot" },
    { id: "systemes", href: "/systemes", icone: "cpu", nom: tx("Systèmes d'IA", "AI systems"), compteur: true },
    { id: "diagnostic", href: "/diagnostic", icone: "diagnostic", nom: tx("Diagnostic de risque", "Risk assessment") },
  ] },
  { titre: tx("Réglementation", "Regulation"), pages: [
    { id: "cadre", href: "/obligations", icone: "balance", nom: tx("Obligations et calendrier", "Obligations & timeline") },
    { id: "texte", href: "/parcourir", icone: "livre", nom: tx("Texte du règlement", "Regulation text") },
  ] },
  { titre: tx("Projet", "Project"), pages: [
    { id: "evaluation", href: "/evaluation", icone: "graphique", nom: tx("Qualité mesurée", "Measured quality") },
    { id: "apropos", href: "/a-propos", icone: "info", nom: tx("À propos", "About") },
  ] },
];

export const PAGES_NAV = () => GROUPES_NAV().flatMap((g) => g.pages);
