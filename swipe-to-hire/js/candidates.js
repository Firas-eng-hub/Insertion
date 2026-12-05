"use strict";

// Localized text is [English, French]. Evidence keys match the vacancy criteria.
const vacancies = {
  frontend: {
    title: ["Junior front-end developer", "Développeur front-end junior"],
    company: "Atelier Nova",
    description: [
      "Build and maintain a workshop booking interface for a network of community spaces.",
      "Concevoir et maintenir une interface de réservation pour un réseau d’ateliers associatifs.",
    ],
    experience: [
      "Coursework, volunteer work and personal projects can demonstrate the same requirements as an internship.",
      "Un projet d’études, associatif ou personnel peut démontrer les mêmes compétences qu’un stage.",
    ],
    essentials: {
      interface: ["Build a responsive web interface", "Créer une interface web responsive"],
      api: ["Integrate an API and handle errors", "Intégrer une API et gérer les erreurs"],
      review: ["Collaborate through Git and code review", "Collaborer avec Git et les revues de code"],
    },
    optional: [["Test keyboard accessibility", "Tester l’accessibilité au clavier"]],
    candidates: [
      {
        id: "C-01", color: "violet",
        headline: ["Community workshop booking tool", "Outil de réservation associatif"],
        summary: [
          "Built a booking prototype for a campus club. The portfolio includes a live demo and a paired code review.",
          "A créé un prototype de réservation pour un club étudiant. Le portfolio présente une démo et une revue de code en binôme.",
        ],
        experience: ["Volunteer project · eight weeks", "Projet associatif · huit semaines"],
        skills: [["CSS Grid", "CSS Grid"], ["Fetch API", "Fetch API"], ["Git", "Git"]],
        evidence: {
          interface: { shown: true, text: ["The demo adapts from phone to desktop.", "La démo s’adapte du mobile à l’ordinateur."] },
          api: { shown: true, text: ["The booking API has a visible retry state.", "Un état d’erreur permet de relancer la requête de réservation."] },
          review: { shown: true, text: ["A pull request shows a peer review and the resulting changes.", "Une pull request montre une revue et les corrections apportées."] },
        },
        extra: ["The demo also documents a keyboard-only booking test.", "La démo documente aussi un test de réservation au clavier."],
        optional: ["Keyboard-only booking test", "Test de réservation au clavier"],
        expected: "shortlist",
        explanation: ["The project provides direct evidence for all three essentials. Its volunteer setting does not change the evidence.", "Le projet apporte des preuves pour les trois critères essentiels. Le cadre associatif ne change pas ces preuves."],
        consequences: {
          shortlist: ["Ask how the candidate handled retries and acted on peer feedback.", "Approfondissez la gestion des erreurs et la prise en compte des retours."],
          pass: ["You skip a dossier that demonstrates every essential, including the reviewed contribution.", "Vous écartez un dossier qui démontre tous les critères, y compris la contribution revue."],
        },
      },
      {
        id: "C-02", color: "rose",
        headline: ["Agency internship and portfolio", "Stage en agence et portfolio"],
        summary: ["Completed a front-end internship and shared an agency landing page plus a reviewed Git contribution.", "Présente une page vitrine réalisée en stage et une contribution Git commentée en revue."],
        experience: ["Agency placement · three months", "Stage en agence · trois mois"],
        skills: [["Responsive CSS", "CSS responsive"], ["Git", "Git"], ["UI design", "Design UI"]],
        evidence: {
          interface: { shown: true, text: ["The landing page includes mobile and desktop layouts.", "La page vitrine comprend des mises en page mobile et bureau."] },
          api: { shown: false, text: ["Portfolio pages use static content. The application gives no API example.", "Les pages du portfolio sont statiques. Le dossier ne contient aucun exemple d’API."] },
          review: { shown: true, text: ["A mentor’s review is visible on a merged change.", "Une modification fusionnée contient la revue du tuteur."] },
        },
        extra: ["The internship report describes design handoff and static content work.", "Le rapport de stage décrit l’intégration de maquettes et de contenu statique."],
        optional: null,
        expected: "pass",
        explanation: ["The internship supports two criteria. It leaves API integration and error handling unverified.", "Le stage démontre deux critères. L’intégration d’API et la gestion d’erreurs restent à vérifier."],
        consequences: {
          shortlist: ["Use part of the interview to verify API integration with a small exercise.", "Consacrez une partie de l’entretien à un exercice court d’intégration d’API."],
          pass: ["Ask for a small API example before reconsidering the shortlist.", "Demandez un exemple court d’intégration d’API avant de réexaminer le dossier."],
        },
      },
      {
        id: "C-03", color: "mint",
        headline: ["Contributor to an open event calendar", "Contribution à un calendrier libre"],
        summary: ["Maintains a community calendar. Screenshots, a failed-request demo and a public contribution are available.", "Maintient un calendrier associatif. Le dossier contient des captures, une démo d’erreur réseau et une contribution publique."],
        experience: ["Open-source contribution · four months", "Contribution open source · quatre mois"],
        skills: [["JavaScript", "JavaScript"], ["API requests", "Requêtes API"], ["Pull requests", "Pull requests"]],
        evidence: {
          interface: { shown: true, text: ["Screenshots show calendar and list layouts for different widths.", "Les captures présentent un calendrier et une liste adaptés à différentes largeurs."] },
          api: { shown: true, text: ["The demo simulates an API failure and recovers on retry.", "La démo simule un échec d’API puis fonctionne après une nouvelle tentative."] },
          review: { shown: true, text: ["A merged pull request documents requested revisions.", "Une pull request fusionnée documente les modifications demandées."] },
        },
        extra: ["The contribution is small and includes links to the exact code changed.", "La contribution est de petite taille et identifie précisément le code modifié."],
        optional: null,
        expected: "shortlist",
        explanation: ["A small, documented contribution can establish the three essentials. Keyboard accessibility remains a useful interview topic.", "Une contribution modeste et documentée peut démontrer les trois critères essentiels. L’accessibilité reste à aborder en entretien."],
        consequences: {
          shortlist: ["Probe the candidate’s own changes and how they would improve accessibility.", "Approfondissez les changements réalisés et les améliorations d’accessibilité envisagées."],
          pass: ["You skip a documented contribution that covers the three essentials.", "Vous écartez une contribution documentée qui couvre les trois critères essentiels."],
        },
      },
      {
        id: "C-04", color: "blue",
        headline: ["Solo dashboard prototype", "Prototype de tableau de bord en solo"],
        summary: ["Built a polished dashboard with live data and error states. The repository contains one initial upload.", "A réalisé un tableau de bord soigné avec données en direct et états d’erreur. Le dépôt contient un seul envoi initial."],
        experience: ["Independent portfolio project", "Projet personnel de portfolio"],
        skills: [["CSS", "CSS"], ["REST", "REST"], ["Keyboard testing", "Tests clavier"]],
        evidence: {
          interface: { shown: true, text: ["The prototype works at narrow and wide widths.", "Le prototype fonctionne sur écran étroit et large."] },
          api: { shown: true, text: ["A recorded demo shows a handled timeout and retry.", "Une vidéo montre la gestion d’un délai dépassé puis une nouvelle tentative."] },
          review: { shown: false, text: ["The repository includes no review or shared contribution.", "Le dépôt ne présente aucune revue ni contribution partagée."] },
        },
        extra: ["The demo includes a keyboard walkthrough of the filters.", "La démo présente l’utilisation des filtres au clavier."],
        optional: ["Keyboard walkthrough", "Parcours clavier"],
        expected: "pass",
        explanation: ["The technical demo meets two essentials. Its polish and accessibility are strengths, and collaboration remains unverified.", "La démo valide deux critères essentiels. La finition et l’accessibilité sont des atouts, et la collaboration reste à vérifier."],
        consequences: {
          shortlist: ["Set aside interview time for a paired exercise to check collaboration.", "Prévoyez un exercice en binôme pendant l’entretien pour vérifier la collaboration."],
          pass: ["Request a reviewed change from another project to verify collaboration.", "Demandez une modification revue dans un autre projet pour vérifier la collaboration."],
        },
      },
      {
        id: "C-05", color: "amber",
        headline: ["Team-built repair appointment app", "Application de rendez-vous en équipe"],
        summary: ["Built the appointment form for a team project. The dossier links the form code, test notes and review.", "A réalisé le formulaire de rendez-vous d’un projet d’équipe. Le dossier relie le code, les notes de test et la revue."],
        experience: ["Course team project · six weeks", "Projet d’études en équipe · six semaines"],
        skills: [["Forms", "Formulaires"], ["API errors", "Erreurs API"], ["Git", "Git"]],
        evidence: {
          interface: { shown: true, text: ["The form was tested at three viewport widths.", "Le formulaire a été testé sur trois largeurs d’écran."] },
          api: { shown: true, text: ["The form handles rejected requests and keeps the entered data.", "Le formulaire gère les requêtes rejetées et conserve les données saisies."] },
          review: { shown: true, text: ["A reviewed change identifies the candidate’s form contribution.", "Une modification commentée identifie la contribution du profil au formulaire."] },
        },
        extra: ["The team demonstrated the final app. The dossier identifies which changes that candidate authored.", "L’équipe a présenté l’application. Le dossier identifie les changements réalisés par ce profil."],
        optional: null,
        expected: "shortlist",
        explanation: ["The dossier attributes concrete work to the candidate and supports all three essential criteria.", "Le dossier attribue des contributions concrètes au profil et démontre les trois critères essentiels."],
        consequences: {
          shortlist: ["Ask how the form preserved data after an error and how the team resolved review feedback.", "Approfondissez la conservation des données après une erreur et le traitement des retours de revue."],
          pass: ["You skip a team project with a traceable contribution that covers all essentials.", "Vous écartez un projet d’équipe dont une contribution identifiable couvre tous les critères."],
        },
      },
    ],
  },
};

function validateVacancy(vacancy) {
  const isLocalized = (value) => Array.isArray(value) && value.length === 2
    && value.every((text) => typeof text === "string" && text.trim());
  if (!vacancy || !vacancy.company || ![vacancy.title, vacancy.description, vacancy.experience].every(isLocalized)
    || !Array.isArray(vacancy.optional) || !vacancy.optional.every(isLocalized)
    || !vacancy.essentials || !Object.keys(vacancy.essentials).length
    || !Object.values(vacancy.essentials).every(isLocalized) || !Array.isArray(vacancy.candidates)
    || !vacancy.candidates.length) return false;

  const ids = new Set();
  return vacancy.candidates.every((candidate) => {
    if (!candidate?.id || ids.has(candidate.id) || !Array.isArray(candidate.skills)
      || !candidate.skills.every(isLocalized) || ![candidate.headline, candidate.summary, candidate.experience,
        candidate.extra, candidate.explanation, candidate.consequences?.pass,
        candidate.consequences?.shortlist].every(isLocalized)
      || (candidate.optional != null && !isLocalized(candidate.optional))) return false;
    ids.add(candidate.id);
    const evidence = Object.keys(vacancy.essentials).map((criterion) => candidate.evidence?.[criterion]);
    if (!evidence.every((item) => typeof item?.shown === "boolean" && isLocalized(item.text))) return false;
    return candidate.expected === (evidence.every((item) => item.shown) ? "shortlist" : "pass");
  });
}

if (typeof module === "object" && module.exports) {
  module.exports = { vacancies, validateVacancy };
} else {
  Object.assign(SwipeToHire, { vacancies, validateVacancy });
}
