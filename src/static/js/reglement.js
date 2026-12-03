/* Connaissance réglementaire utilisée par le diagnostic et le tableau de bord.
   Tout vient du règlement (UE) 2024/1689 tel que publié le 12 juillet 2024 : chaque règle pointe
   vers l'identifiant du passage dans l'index (article-5-par-1, annexe-III…), lisible dans le panneau. */

export const NIVEAUX = {
  interdit: {
    couleur: "var(--r-interdit)", icone: "interdit", article: "article-5",
    nom: { fr: "Risque inacceptable", en: "Unacceptable risk" }, court: { fr: "Interdit", en: "Prohibited" },
    description: {
      fr: "Pratiques contraires aux valeurs de l'Union : elles sont interdites depuis le 2 février 2025, quel que soit le rôle de l'organisation.",
      en: "Practices that contradict EU values: banned since 2 February 2025, whatever the organisation's role.",
    },
    exemples: { fr: ["Notation sociale", "Manipulation subliminale", "Reconnaissance des émotions au travail", "Moissonnage d'images faciales"], en: ["Social scoring", "Subliminal manipulation", "Emotion recognition at work", "Untargeted facial scraping"] },
  },
  haut: {
    couleur: "var(--r-haut)", icone: "alerte", article: "article-6",
    nom: { fr: "Haut risque", en: "High risk" }, court: { fr: "Haut risque", en: "High risk" },
    description: {
      fr: "Systèmes qui peuvent affecter la santé, la sécurité ou les droits fondamentaux : autorisés, mais soumis aux exigences les plus lourdes (chapitre III).",
      en: "Systems that can affect health, safety or fundamental rights: allowed, but subject to the heaviest requirements (Chapter III).",
    },
    exemples: { fr: ["Tri de CV", "Score de crédit", "Notation d'examens", "Composant de sécurité d'un dispositif médical"], en: ["CV screening", "Credit scoring", "Exam grading", "Safety component of a medical device"] },
  },
  limite: {
    couleur: "var(--r-limite)", icone: "oeil", article: "article-50",
    nom: { fr: "Risque limité", en: "Limited risk" }, court: { fr: "Transparence", en: "Transparency" },
    description: {
      fr: "Systèmes qui interagissent avec des personnes ou génèrent du contenu : les personnes doivent savoir qu'elles ont affaire à une IA (article 50).",
      en: "Systems that interact with people or generate content: people must know they are dealing with AI (Article 50).",
    },
    exemples: { fr: ["Chatbot", "Génération d'images", "Hypertrucage (deepfake)", "Texte publié pour informer le public"], en: ["Chatbot", "Image generation", "Deepfake", "Text published to inform the public"] },
  },
  minimal: {
    couleur: "var(--r-minimal)", icone: "bouclier_ok", article: "article-95",
    nom: { fr: "Risque minimal", en: "Minimal risk" }, court: { fr: "Minimal", en: "Minimal" },
    description: {
      fr: "La grande majorité des systèmes : pas d'exigence spécifique au-delà de la maîtrise de l'IA (article 4) ; codes de conduite volontaires encouragés.",
      en: "The vast majority of systems: no specific requirement beyond AI literacy (Article 4); voluntary codes of conduct encouraged.",
    },
    exemples: { fr: ["Filtre anti-spam", "Prévision de la demande", "Recommandation de contenus", "IA dans un jeu vidéo"], en: ["Spam filter", "Demand forecasting", "Content recommendation", "AI in a video game"] },
  },
};
export const ORDRE_NIVEAUX = ["interdit", "haut", "limite", "minimal"];

export const GPAI = {
  couleur: "var(--r-gpai)", icone: "couches", article: "article-53",
  nom: { fr: "IA à usage général", en: "General-purpose AI" },
  description: {
    fr: "Les fournisseurs de modèles à usage général (comme les grands modèles de langage) ont leurs propres obligations depuis le 2 août 2025 ; celles-ci sont renforcées pour les modèles présentant un risque systémique.",
    en: "Providers of general-purpose models (such as large language models) have their own obligations since 2 August 2025, reinforced for models with systemic risk.",
  },
};

export const ROLES = {
  fournisseur: { fr: "Fournisseur", en: "Provider", detail: { fr: "Vous développez le système (ou le faites développer) et le mettez sur le marché sous votre nom.", en: "You develop the system (or have it developed) and place it on the market under your name." }, article: "article-3-point-3" },
  deployeur: { fr: "Déployeur", en: "Deployer", detail: { fr: "Vous utilisez sous votre autorité un système fourni par un tiers, dans un cadre professionnel.", en: "You use a system supplied by a third party, under your authority, in a professional context." }, article: "article-3-point-4" },
  les_deux: { fr: "Fournisseur et déployeur", en: "Provider and deployer", detail: { fr: "Vous développez le système et l'utilisez vous-même.", en: "You develop the system and use it yourself." }, article: "article-3-point-3" },
};

export const SECTEURS = {
  rh: { fr: "Ressources humaines", en: "Human resources" },
  finance: { fr: "Banque et assurance", en: "Banking & insurance" },
  sante: { fr: "Santé", en: "Healthcare" },
  education: { fr: "Éducation", en: "Education" },
  public: { fr: "Secteur public", en: "Public sector" },
  industrie: { fr: "Industrie", en: "Manufacturing" },
  commerce: { fr: "Commerce et service client", en: "Retail & customer service" },
  transport: { fr: "Transport et mobilité", en: "Transport & mobility" },
  juridique: { fr: "Juridique", en: "Legal" },
  autre: { fr: "Autre", en: "Other" },
};

// Article 5, paragraphe 1, points a) à h)
export const INTERDITS = [
  { id: "manipulation", fr: ["Techniques subliminales ou manipulatrices", "Altérer le comportement d'une personne à son insu, en lui causant un préjudice important."], en: ["Subliminal or manipulative techniques", "Distorting a person's behaviour without their awareness, causing significant harm."] },
  { id: "vulnerabilites", fr: ["Exploitation de vulnérabilités", "Exploiter l'âge, un handicap ou la situation sociale ou économique d'une personne."], en: ["Exploiting vulnerabilities", "Exploiting a person's age, disability or social or economic situation."] },
  { id: "notation_sociale", fr: ["Notation sociale", "Évaluer ou classer des personnes selon leur comportement social, avec un traitement défavorable."], en: ["Social scoring", "Evaluating or classifying people by their social behaviour, leading to detrimental treatment."] },
  { id: "police_predictive", fr: ["Prédiction d'infractions par profilage", "Évaluer le risque qu'une personne commette une infraction sur la seule base de son profil."], en: ["Predicting crime from profiling", "Assessing the risk that a person commits an offence based solely on profiling."] },
  { id: "moissonnage", fr: ["Moissonnage d'images faciales", "Constituer des bases de reconnaissance faciale par collecte non ciblée (internet, vidéosurveillance)."], en: ["Untargeted facial scraping", "Building facial recognition databases by untargeted scraping (internet, CCTV)."] },
  { id: "emotions_travail", fr: ["Émotions au travail ou à l'école", "Inférer les émotions de personnes sur le lieu de travail ou dans l'enseignement (hors raisons médicales ou de sécurité)."], en: ["Emotions at work or school", "Inferring emotions in the workplace or in education (except for medical or safety reasons)."] },
  { id: "categorisation", fr: ["Catégorisation biométrique sensible", "Déduire l'origine, les opinions politiques, la religion ou l'orientation sexuelle à partir de données biométriques."], en: ["Sensitive biometric categorisation", "Inferring race, political opinions, religion or sexual orientation from biometric data."] },
  { id: "identification_temps_reel", fr: ["Identification biométrique en temps réel", "Identifier à distance et en temps réel des personnes dans l'espace public, à des fins répressives."], en: ["Real-time biometric identification", "Remote real-time identification of people in public spaces for law enforcement."] },
];

// Annexe III, points 1 à 8
export const ANNEXE3 = [
  { id: "biometrie", n: 1, fr: ["Biométrie", "Identification biométrique à distance, catégorisation biométrique, reconnaissance des émotions."], en: ["Biometrics", "Remote biometric identification, biometric categorisation, emotion recognition."] },
  { id: "infrastructures", n: 2, fr: ["Infrastructures critiques", "Composants de sécurité du trafic routier, de l'eau, du gaz, du chauffage, de l'électricité, du numérique."], en: ["Critical infrastructure", "Safety components for road traffic, water, gas, heating, electricity, digital infrastructure."] },
  { id: "education", n: 3, fr: ["Éducation et formation", "Admission, évaluation des acquis, orientation, surveillance des examens."], en: ["Education & training", "Admission, assessment of learning outcomes, steering, exam proctoring."] },
  { id: "emploi", n: 4, fr: ["Emploi et gestion des travailleurs", "Recrutement, tri de CV, promotion, licenciement, attribution des tâches, évaluation."], en: ["Employment & workers", "Recruitment, CV screening, promotion, termination, task allocation, evaluation."] },
  { id: "services", n: 5, fr: ["Services essentiels", "Prestations publiques, solvabilité et score de crédit, tarification assurance vie et santé, appels d'urgence."], en: ["Essential services", "Public benefits, creditworthiness and credit scoring, life and health insurance pricing, emergency calls."] },
  { id: "repression", n: 6, fr: ["Répression", "Évaluation des risques de victimisation ou de récidive, fiabilité des preuves, profilage."], en: ["Law enforcement", "Victim or re-offending risk assessment, evidence reliability, profiling."] },
  { id: "migration", n: 7, fr: ["Migration et frontières", "Examen des demandes d'asile, de visa, de titre de séjour ; évaluation des risques."], en: ["Migration & borders", "Examining asylum, visa and residence applications; risk assessment."] },
  { id: "justice", n: 8, fr: ["Justice et démocratie", "Aide aux décisions de justice, influence sur le résultat d'élections ou de référendums."], en: ["Justice & democracy", "Assisting judicial decisions, influencing the outcome of elections or referendums."] },
];

// Article 6, paragraphe 3 : conditions de la dérogation
export const DEROGATIONS = {
  fr: ["exécuter une tâche procédurale étroite", "améliorer le résultat d'une activité humaine déjà réalisée", "détecter des schémas de décision sans remplacer l'évaluation humaine", "exécuter une tâche préparatoire à une évaluation"],
  en: ["perform a narrow procedural task", "improve the result of a previously completed human activity", "detect decision-making patterns without replacing the human assessment", "perform a preparatory task to an assessment"],
};

// Article 50
export const TRANSPARENCE = [
  { id: "interaction", article: "article-50-par-1", role: "fournisseur", fr: ["Interagit directement avec des personnes", "Chatbot, assistant vocal, agent conversationnel."], en: ["Interacts directly with people", "Chatbot, voice assistant, conversational agent."] },
  { id: "synthetique", article: "article-50-par-2", role: "fournisseur", fr: ["Génère du contenu synthétique", "Texte, image, audio ou vidéo produits par l'IA."], en: ["Generates synthetic content", "AI-generated text, images, audio or video."] },
  { id: "emotion", article: "article-50-par-3", role: "deployeur", fr: ["Reconnaît des émotions ou catégorise par la biométrie", "Hors des cas interdits (travail, enseignement)."], en: ["Recognises emotions or categorises biometrically", "Outside the prohibited cases (work, education)."] },
  { id: "deepfake", article: "article-50-par-4", role: "deployeur", fr: ["Produit des hypertrucages", "Image, audio ou vidéo ressemblant à des personnes, lieux ou événements réels."], en: ["Produces deepfakes", "Image, audio or video resembling real people, places or events."] },
  { id: "texte_public", article: "article-50-par-4", role: "deployeur", fr: ["Publie du texte pour informer le public", "Sur des questions d'intérêt public, sans relecture éditoriale humaine."], en: ["Publishes text to inform the public", "On matters of public interest, without human editorial review."] },
];

export const CATEGORIES = {
  gouvernance: { fr: "Gouvernance et risques", en: "Governance & risk", court: { fr: "Gouvernance", en: "Governance" }, icone: "institution" },
  donnees: { fr: "Données et documentation", en: "Data & documentation", court: { fr: "Données", en: "Data" }, icone: "base" },
  transparence: { fr: "Transparence et information", en: "Transparency & information", court: { fr: "Transparence", en: "Transparency" }, icone: "oeil" },
  supervision: { fr: "Contrôle humain", en: "Human oversight", court: { fr: "Contrôle", en: "Oversight" }, icone: "utilisateurs" },
  technique: { fr: "Robustesse et sécurité", en: "Robustness & security", court: { fr: "Robustesse", en: "Robustness" }, icone: "bouclier_ok" },
  conformite: { fr: "Conformité et enregistrement", en: "Conformity & registration", court: { fr: "Conformité", en: "Conformity" }, icone: "diagnostic" },
  suivi: { fr: "Surveillance et incidents", en: "Monitoring & incidents", court: { fr: "Surveillance", en: "Monitoring" }, icone: "activite" },
};

const F = "fournisseur", D = "deployeur";
// Catalogue des obligations, dans l'ordre où il est conseillé de les traiter
export const OBLIGATIONS = [
  { id: "cessation", cat: "conformite", art: "article-5", roles: [F, D], fr: ["Arrêter ou modifier la pratique interdite", "Le système ne peut être ni mis sur le marché ni utilisé dans l'Union."], en: ["Stop or redesign the prohibited practice", "The system may not be placed on the market or used in the EU."] },
  { id: "litteratie", cat: "gouvernance", art: "article-4", roles: [F, D], fr: ["Maîtrise de l'IA du personnel", "Former les personnes qui conçoivent ou utilisent le système à ses capacités et à ses risques."], en: ["AI literacy of staff", "Train the people who build or use the system on its capabilities and risks."] },

  { id: "f_risques", cat: "gouvernance", art: "article-9", roles: [F], fr: ["Système de gestion des risques", "Identifier, évaluer et atténuer les risques sur tout le cycle de vie du système."], en: ["Risk management system", "Identify, assess and mitigate risks across the system's whole lifecycle."] },
  { id: "f_donnees", cat: "donnees", art: "article-10", roles: [F], fr: ["Gouvernance des données", "Jeux d'entraînement, de validation et de test pertinents, représentatifs et examinés pour les biais."], en: ["Data governance", "Relevant, representative training, validation and test sets, examined for bias."] },
  { id: "f_doc", cat: "donnees", art: "article-11", roles: [F], fr: ["Documentation technique (annexe IV)", "Établie avant la mise sur le marché et tenue à jour."], en: ["Technical documentation (Annex IV)", "Drawn up before placing on the market and kept up to date."] },
  { id: "f_journaux", cat: "donnees", art: "article-12", roles: [F], fr: ["Journalisation automatique", "Le système enregistre les événements utiles à la traçabilité de son fonctionnement."], en: ["Automatic logging", "The system records events needed to trace how it operates."] },
  { id: "f_notice", cat: "transparence", art: "article-13", roles: [F], fr: ["Notice d'utilisation pour les déployeurs", "Capacités, limites, niveau d'exactitude et mesures de contrôle humain."], en: ["Instructions for use for deployers", "Capabilities, limitations, accuracy level and human oversight measures."] },
  { id: "f_supervision", cat: "supervision", art: "article-14", roles: [F], fr: ["Conception pour le contrôle humain", "Des personnes doivent pouvoir comprendre, surveiller et arrêter le système."], en: ["Designed for human oversight", "People must be able to understand, monitor and stop the system."] },
  { id: "f_robustesse", cat: "technique", art: "article-15", roles: [F], fr: ["Exactitude, robustesse et cybersécurité", "Niveau approprié, déclaré dans la notice, résistant aux erreurs et aux attaques."], en: ["Accuracy, robustness and cybersecurity", "An appropriate level, declared in the instructions, resilient to errors and attacks."] },
  { id: "f_qualite", cat: "gouvernance", art: "article-17", roles: [F], fr: ["Système de gestion de la qualité", "Politiques, procédures et instructions documentées pour garantir la conformité."], en: ["Quality management system", "Documented policies, procedures and instructions that ensure compliance."] },
  { id: "f_evaluation", cat: "conformite", art: "article-43", roles: [F], fr: ["Évaluation de la conformité", "Contrôle interne ou organisme notifié selon le cas, avant la mise sur le marché."], en: ["Conformity assessment", "Internal control or notified body as applicable, before placing on the market."] },
  { id: "f_declaration", cat: "conformite", art: "article-47", roles: [F], fr: ["Déclaration UE de conformité", "Rédigée, signée et conservée dix ans."], en: ["EU declaration of conformity", "Drawn up, signed and kept for ten years."] },
  { id: "f_ce", cat: "conformite", art: "article-48", roles: [F], fr: ["Marquage CE", "Apposé de façon visible, lisible et indélébile."], en: ["CE marking", "Affixed visibly, legibly and indelibly."] },
  { id: "f_enregistrement", cat: "conformite", art: "article-49", roles: [F], fr: ["Enregistrement dans la base de l'UE", "Le fournisseur enregistre le système avant sa mise sur le marché."], en: ["Registration in the EU database", "The provider registers the system before placing it on the market."] },
  { id: "f_surveillance", cat: "suivi", art: "article-72", roles: [F], fr: ["Surveillance après commercialisation", "Collecter et analyser les données de performance tout au long de la vie du système."], en: ["Post-market monitoring", "Collect and analyse performance data throughout the system's life."] },
  { id: "f_incidents", cat: "suivi", art: "article-73", roles: [F], fr: ["Signalement des incidents graves", "Aux autorités de surveillance du marché, dans les délais prévus."], en: ["Serious incident reporting", "To market surveillance authorities, within the set deadlines."] },
  { id: "f_derogation", cat: "donnees", art: "article-6-par-4", roles: [F], fr: ["Documenter l'évaluation « pas de haut risque »", "Avant la mise sur le marché, et enregistrer le système (article 49, paragraphe 2)."], en: ["Document the “not high-risk” assessment", "Before placing on the market, and register the system (Article 49(2))."] },

  { id: "d_usage", cat: "gouvernance", art: "article-26-par-1", roles: [D], fr: ["Utilisation conforme à la notice", "Mesures techniques et organisationnelles pour respecter la notice du fournisseur."], en: ["Use in line with the instructions", "Technical and organisational measures to follow the provider's instructions."] },
  { id: "d_supervision", cat: "supervision", art: "article-26-par-2", roles: [D], fr: ["Confier le contrôle humain", "À des personnes qui ont la compétence, la formation et l'autorité nécessaires."], en: ["Assign human oversight", "To people with the necessary competence, training and authority."] },
  { id: "d_donnees", cat: "donnees", art: "article-26-par-4", roles: [D], fr: ["Données d'entrée pertinentes", "Les données que vous fournissez sont pertinentes et suffisamment représentatives."], en: ["Relevant input data", "The data you feed in is relevant and sufficiently representative."] },
  { id: "d_surveillance", cat: "suivi", art: "article-26-par-5", roles: [D], fr: ["Surveiller le fonctionnement", "Et informer le fournisseur et les autorités en cas de risque ou d'incident grave."], en: ["Monitor operation", "And inform the provider and authorities of any risk or serious incident."] },
  { id: "d_journaux", cat: "donnees", art: "article-26-par-6", roles: [D], fr: ["Conserver les journaux", "Pendant au moins six mois, sauf disposition contraire."], en: ["Keep the logs", "For at least six months, unless otherwise provided."] },
  { id: "d_travailleurs", cat: "transparence", art: "article-26-par-7", roles: [D], fr: ["Informer les travailleurs", "Et leurs représentants, avant la mise en service sur le lieu de travail."], en: ["Inform workers", "And their representatives, before putting the system into use at work."] },
  { id: "d_personnes", cat: "transparence", art: "article-26-par-11", roles: [D], fr: ["Informer les personnes concernées", "Qu'elles font l'objet d'une décision prise ou assistée par le système."], en: ["Inform affected persons", "That they are subject to a decision made or assisted by the system."] },
  { id: "d_aidf", cat: "gouvernance", art: "article-27", roles: [D], fr: ["Analyse d'impact sur les droits fondamentaux", "Obligatoire pour les organismes publics et pour le crédit et l'assurance."], en: ["Fundamental rights impact assessment", "Required for public bodies and for credit and insurance uses."] },
  { id: "d_explication", cat: "transparence", art: "article-86", roles: [D], fr: ["Pouvoir expliquer les décisions", "Toute personne concernée peut obtenir une explication claire du rôle du système."], en: ["Be able to explain decisions", "Any affected person can obtain a clear explanation of the system's role."] },

  { id: "t_interaction", cat: "transparence", art: "article-50-par-1", roles: [F], fr: ["Signaler l'interaction avec une IA", "Les personnes sont informées qu'elles échangent avec un système d'IA."], en: ["Disclose AI interaction", "People are informed that they are interacting with an AI system."] },
  { id: "t_marquage", cat: "transparence", art: "article-50-par-2", roles: [F], fr: ["Marquer les contenus générés", "Marquage lisible par machine indiquant qu'un contenu est artificiel."], en: ["Mark generated content", "Machine-readable marking showing the content is artificial."] },
  { id: "t_emotion", cat: "transparence", art: "article-50-par-3", roles: [D], fr: ["Informer les personnes exposées", "À un système de reconnaissance des émotions ou de catégorisation biométrique."], en: ["Inform exposed persons", "Of an emotion recognition or biometric categorisation system."] },
  { id: "t_deepfake", cat: "transparence", art: "article-50-par-4", roles: [D], fr: ["Déclarer les hypertrucages", "Indiquer que le contenu a été généré ou manipulé par une IA."], en: ["Disclose deepfakes", "State that the content was generated or manipulated by AI."] },
  { id: "t_texte", cat: "transparence", art: "article-50-par-4", roles: [D], fr: ["Déclarer les textes générés", "Publiés pour informer le public, sauf relecture éditoriale humaine."], en: ["Disclose generated text", "Published to inform the public, unless under human editorial review."] },

  { id: "g_doc", cat: "donnees", art: "article-53-par-1", roles: [F], fr: ["Documentation technique du modèle", "Entraînement, tests et résultats d'évaluation (annexe XI)."], en: ["Model technical documentation", "Training, testing and evaluation results (Annex XI)."] },
  { id: "g_aval", cat: "transparence", art: "article-53-par-1", roles: [F], fr: ["Informations pour les fournisseurs en aval", "Pour qu'ils comprennent les capacités et les limites du modèle (annexe XII)."], en: ["Information for downstream providers", "So they understand the model's capabilities and limitations (Annex XII)."] },
  { id: "g_auteur", cat: "conformite", art: "article-53-par-1", roles: [F], fr: ["Politique de respect du droit d'auteur", "Y compris le respect des réservations de droits (opt-out)."], en: ["Copyright compliance policy", "Including respect for rights reservations (opt-outs)."] },
  { id: "g_resume", cat: "transparence", art: "article-53-par-1", roles: [F], fr: ["Résumé public des données d'entraînement", "Suffisamment détaillé, selon le modèle fourni par le Bureau de l'IA."], en: ["Public summary of training content", "Sufficiently detailed, using the AI Office template."] },
  { id: "s_notification", cat: "conformite", art: "article-52", roles: [F], fr: ["Notifier la Commission", "Dans les deux semaines suivant le franchissement du seuil de risque systémique."], en: ["Notify the Commission", "Within two weeks of meeting the systemic-risk threshold."] },
  { id: "s_evaluation", cat: "technique", art: "article-55", roles: [F], fr: ["Évaluation du modèle et tests adverses", "Selon des protocoles normalisés reflétant l'état de l'art."], en: ["Model evaluation and adversarial testing", "Using standardised, state-of-the-art protocols."] },
  { id: "s_risques", cat: "gouvernance", art: "article-55", roles: [F], fr: ["Atténuer les risques systémiques", "Évaluer et atténuer les risques au niveau de l'Union, et leurs sources."], en: ["Mitigate systemic risks", "Assess and mitigate risks at Union level, and their sources."] },
  { id: "s_incidents", cat: "suivi", art: "article-55", roles: [F], fr: ["Suivre et signaler les incidents graves", "Au Bureau de l'IA, avec les mesures correctives possibles."], en: ["Track and report serious incidents", "To the AI Office, with possible corrective measures."] },
  { id: "s_cyber", cat: "technique", art: "article-55", roles: [F], fr: ["Cybersécurité du modèle", "Protection adéquate du modèle et de son infrastructure physique."], en: ["Model cybersecurity", "Adequate protection of the model and its physical infrastructure."] },
];
export const OBLIGATION_PAR_ID = Object.fromEntries(OBLIGATIONS.map((o) => [o.id, o]));

// Article 113 (et 111, paragraphe 3)
export const DATES = [
  { id: "vigueur", date: "2024-08-01", article: "article-113", fr: ["Entrée en vigueur", "Le règlement est publié et entre en vigueur ; ses dispositions s'appliquent ensuite par étapes."], en: ["Entry into force", "The regulation is published and enters into force; its provisions then apply in stages."] },
  { id: "interdits", date: "2025-02-02", article: "article-113", fr: ["Interdictions et maîtrise de l'IA", "Chapitres I et II : pratiques interdites (article 5) et maîtrise de l'IA (article 4)."], en: ["Prohibitions and AI literacy", "Chapters I and II: prohibited practices (Article 5) and AI literacy (Article 4)."] },
  { id: "gpai", date: "2025-08-02", article: "article-113", fr: ["Modèles à usage général et sanctions", "Chapitre V (IA à usage général), gouvernance, organismes notifiés et sanctions."], en: ["General-purpose models and penalties", "Chapter V (general-purpose AI), governance, notified bodies and penalties."] },
  { id: "general", date: "2026-08-02", article: "article-113", fr: ["Application générale", "Systèmes à haut risque de l'annexe III et obligations de transparence (article 50)."], en: ["General application", "Annex III high-risk systems and transparency obligations (Article 50)."] },
  { id: "annexe1", date: "2027-08-02", article: "article-113", fr: ["Produits de l'annexe I", "Haut risque au titre de l'article 6, paragraphe 1 ; modèles à usage général mis sur le marché avant août 2025."], en: ["Annex I products", "High risk under Article 6(1); general-purpose models placed on the market before August 2025."] },
];
export const DATE_PAR_ID = Object.fromEntries(DATES.map((d) => [d.id, d]));

// Article 99 (et 101 pour les fournisseurs de modèles à usage général)
export const SANCTIONS = [
  { montant: 35, pct: 7, article: "article-99-par-3", fr: "Pratiques interdites (article 5)", en: "Prohibited practices (Article 5)", couleur: "var(--r-interdit)" },
  { montant: 15, pct: 3, article: "article-99-par-4", fr: "Autres obligations (opérateurs, organismes notifiés, transparence)", en: "Other obligations (operators, notified bodies, transparency)", couleur: "var(--r-haut)" },
  { montant: 15, pct: 3, article: "article-101", fr: "Fournisseurs de modèles à usage général", en: "Providers of general-purpose AI models", couleur: "var(--r-gpai)" },
  { montant: 7.5, pct: 1, article: "article-99-par-5", fr: "Informations inexactes fournies aux autorités", en: "Incorrect information supplied to authorities", couleur: "var(--r-limite)" },
];

export const REPONSES_VIDES = () => ({
  role: "deployeur", public: false, interdits: [], annexe1: false, annexe3: [],
  derogation: false, profilage: false, transparence: [], gpai: "non",
});

const estFournisseur = (r) => r.role === "fournisseur" || r.role === "les_deux";
const estDeployeur = (r) => r.role === "deployeur" || r.role === "les_deux";

/** Classe un système à partir des réponses du diagnostic. Renvoie le niveau et les motifs, articles à l'appui. */
export function classer(r) {
  const motifs = [];
  let niveau = "minimal", voie = null;

  for (const id of r.interdits || []) {
    const p = INTERDITS.find((x) => x.id === id);
    if (p) motifs.push({ ton: "interdit", article: "article-5-par-1", fr: `Pratique interdite : ${p.fr[0].toLowerCase()}.`, en: `Prohibited practice: ${p.en[0].toLowerCase()}.` });
  }
  if (motifs.length) niveau = "interdit";

  const annexe3 = (r.annexe3 || []).map((id) => ANNEXE3.find((x) => x.id === id)).filter(Boolean);
  const derogee = annexe3.length && r.derogation && !r.profilage;
  if (niveau !== "interdit") {
    if (r.annexe1) {
      niveau = "haut"; voie = "annexe1";
      motifs.push({ ton: "haut", article: "article-6-par-1", fr: "Composant de sécurité d'un produit couvert par l'annexe I et soumis à une évaluation par un tiers.", en: "Safety component of a product covered by Annex I and subject to third-party assessment." });
    }
    if (annexe3.length && !derogee) {
      niveau = "haut"; voie = voie || "annexe3";
      for (const d of annexe3) motifs.push({ ton: "haut", article: "annexe-III", fr: `Cas d'usage de l'annexe III, point ${d.n} : ${d.fr[0].toLowerCase()}.`, en: `Annex III use case, point ${d.n}: ${d.en[0].toLowerCase()}.` });
      if (r.derogation && r.profilage) motifs.push({ ton: "haut", article: "article-6-par-3", fr: "Le système effectue un profilage de personnes : la dérogation de l'article 6, paragraphe 3, ne s'applique pas.", en: "The system profiles natural persons: the Article 6(3) derogation does not apply." });
    }
    if (derogee && niveau !== "haut") {
      motifs.push({ ton: "minimal", article: "article-6-par-3", fr: "Domaine de l'annexe III, mais dérogation de l'article 6, paragraphe 3 : pas de risque important, à documenter.", en: "Annex III area, but Article 6(3) derogation: no significant risk, to be documented." });
    }
  }

  const transparence = (r.transparence || []).map((id) => TRANSPARENCE.find((x) => x.id === id)).filter(Boolean);
  if (niveau !== "interdit") {
    for (const tr of transparence) motifs.push({ ton: "limite", article: tr.article, fr: `Transparence : ${tr.fr[0].toLowerCase()}.`, en: `Transparency: ${tr.en[0].toLowerCase()}.` });
    if (transparence.length && niveau === "minimal") niveau = "limite";
  }

  const gpai = r.gpai === "modele" || r.gpai === "systemique" ? r.gpai : null;
  if (gpai) motifs.push({ ton: "gpai", article: gpai === "systemique" ? "article-51" : "article-53", fr: gpai === "systemique" ? "Modèle d'IA à usage général présentant un risque systémique." : "Fournisseur d'un modèle d'IA à usage général.", en: gpai === "systemique" ? "General-purpose AI model with systemic risk." : "Provider of a general-purpose AI model." });

  if (!motifs.length) motifs.push({ ton: "minimal", article: "article-95", fr: "Aucun critère d'interdiction, de haut risque ou de transparence n'est rempli.", en: "No prohibition, high-risk or transparency criterion is met." });

  const echeance = niveau === "interdit" ? "interdits" : niveau === "haut" ? (voie === "annexe1" ? "annexe1" : "general")
    : niveau === "limite" ? "general" : gpai ? "gpai" : "interdits";
  return { niveau, voie, gpai, derogee: Boolean(derogee), motifs, echeance };
}

/** Obligations applicables, selon le niveau, la voie et le rôle. */
export function obligationsApplicables(r, c = classer(r)) {
  const ids = ["litteratie"];
  const ajouter = (...x) => x.forEach((id) => !ids.includes(id) && ids.push(id));
  if (c.niveau === "interdit") return ["cessation", "litteratie"];
  if (c.niveau === "haut") {
    if (estFournisseur(r)) ajouter("f_risques", "f_donnees", "f_doc", "f_journaux", "f_notice", "f_supervision", "f_robustesse", "f_qualite", "f_evaluation", "f_declaration", "f_ce", "f_enregistrement", "f_surveillance", "f_incidents");
    if (estDeployeur(r)) {
      ajouter("d_usage", "d_supervision", "d_donnees", "d_surveillance", "d_journaux", "d_travailleurs", "d_personnes");
      if (r.public || (r.annexe3 || []).includes("services")) ajouter("d_aidf");
      ajouter("d_explication");
    }
  }
  if (c.derogee && c.niveau !== "haut" && estFournisseur(r)) ajouter("f_derogation");
  const parTransparence = { interaction: "t_interaction", synthetique: "t_marquage", emotion: "t_emotion", deepfake: "t_deepfake", texte_public: "t_texte" };
  for (const id of r.transparence || []) {
    const o = OBLIGATION_PAR_ID[parTransparence[id]];
    if (o && o.roles.some((role) => (role === F ? estFournisseur(r) : estDeployeur(r)))) ajouter(o.id);
  }
  if (c.gpai) ajouter("g_doc", "g_aval", "g_auteur", "g_resume");
  if (c.gpai === "systemique") ajouter("s_notification", "s_evaluation", "s_risques", "s_incidents", "s_cyber");
  return OBLIGATIONS.filter((o) => ids.includes(o.id)).map((o) => o.id);
}

/** Date d'application d'une obligation pour un système donné. */
export function echeanceObligation(id, c) {
  if (id === "litteratie" || id === "cessation") return DATE_PAR_ID.interdits.date;
  if (id.startsWith("g_") || id.startsWith("s_")) return DATE_PAR_ID.gpai.date;
  if ((id.startsWith("f_") || id.startsWith("d_")) && c.voie === "annexe1") return DATE_PAR_ID.annexe1.date;
  return DATE_PAR_ID.general.date;
}
