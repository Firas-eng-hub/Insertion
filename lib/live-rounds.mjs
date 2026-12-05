import candidateData from "../swipe-to-hire/js/candidates.js";

const vacancy = candidateData.vacancies.frontend;
const [volunteer, agency, , solo] = vacancy.candidates;

function profile(candidate) {
  return {
    title: candidate.headline, summary: candidate.summary,
    facts: Object.values(candidate.evidence).map((item) => item.text),
  };
}

export const ROLE = {
  title: vacancy.title,
  mission: [
    "The campus festival is tomorrow. Hire someone who can keep workshop bookings working.",
    "Le festival du campus a lieu demain. Recrutez quelqu’un qui peut faire fonctionner les réservations des ateliers.",
  ],
  requirements: Object.values(vacancy.essentials),
};

const decisions = [
  { value: "pass", label: ["Pass", "Écarter"] },
  { value: "shortlist", label: ["Shortlist", "Présélectionner"] },
];

export const ROUNDS = [
  {
    cards: [{
      ...profile(agency),
      title: ["The agency internship", "Le stage en agence"],
      summary: [
        "An impressive internship portfolio promises a « live API demo ». The submitted page is responsive and has a reviewed Git change.",
        "Un portfolio de stage soigné promet une « démo API en direct ». La page est responsive et sa modification Git a été revue.",
      ],
      facts: [
        ...profile(agency).facts.filter((_, index) => index !== 1),
        ["The API demo in the portfolio is a screenshot.", "La démo API du portfolio est une capture d’écran."],
      ],
    }],
    options: decisions, expected: "pass",
    headline: ["The API demo was a screenshot.", "La démo API était une capture d’écran."],
    explanation: [
      "The portfolio demonstrates a responsive layout and collaboration. Ask for a working example before treating API integration as demonstrated.",
      "Le portfolio montre une mise en page responsive et une collaboration. Demandez un exemple fonctionnel pour vérifier l’intégration d’API.",
    ],
  },
  {
    cards: [{
      ...profile(volunteer),
      title: ["“Just a form for the club”", "« Juste un formulaire pour le club »"],
      summary: [
        "A campus volunteer undersells a booking prototype. The dossier contains a responsive demo, a retry test and a peer review.",
        "Un bénévole présente modestement un prototype de réservation. Le dossier contient une démo responsive, un test de reprise et une revue par un pair.",
      ],
    }],
    options: decisions, expected: "shortlist",
    headline: ["The humble club form had an error recovery plan.", "Le petit formulaire du club savait se relever après une panne."],
    explanation: [
      "The work demonstrates all three essentials. Invite the candidate and ask how they implemented retry and acted on the review.",
      "Le projet démontre les trois critères essentiels. Invitez la personne à expliquer la reprise après erreur et les corrections issues de la revue.",
    ],
  },
  {
    cards: [{
      ...profile(solo),
      title: ["The « team player » dashboard", "Le tableau de bord « esprit d’équipe »"],
      facts: [
        ["The layout adapts to a phone and desktop.", "La mise en page s’adapte au téléphone et à l’ordinateur."],
        ["A recorded demo shows a timeout and a successful retry.", "Une démo montre une requête expirée puis une tentative réussie."],
        ["Git contains one commit called « final_final ». No review appears.", "Git contient un seul commit appelé « final_final ». Aucune revue n’apparaît."],
      ],
    }],
    options: decisions, expected: "pass",
    headline: ["Git’s entire witness statement was « final_final ».", "Le seul témoignage de Git tenait en deux mots « final_final »."],
    explanation: [
      "The technical demo looks solid. A reviewed contribution or a paired exercise would give you the missing collaboration evidence.",
      "La démo technique est solide. Une contribution revue ou un exercice en binôme apporterait la preuve de collaboration manquante.",
    ],
  },
  {
    prompt: [
      "One interview slot. Both meet the essentials. Who has the stronger evidence against double bookings tomorrow?",
      "Un seul entretien. Les deux démontrent les critères essentiels. Quel profil apporte la meilleure preuve contre les réservations en double demain ?",
    ],
    cards: [
      {
        title: ["A · The accessibility builder", "A · Le parcours accessible"],
        summary: [
          "Built a responsive, keyboard-friendly booking form with a reviewed contribution.",
          "A réalisé un formulaire responsive utilisable au clavier, avec une contribution revue.",
        ],
        facts: [
          ["Tests keyboard navigation and announces errors to screen readers.", "Teste le clavier et annonce les erreurs aux lecteurs d’écran."],
          ["Retries failed requests. The dossier shows no test for duplicate bookings.", "Relance les requêtes échouées. Aucun test de réservations en double dans le dossier."],
        ],
      },
      {
        title: ["B · The retry tester", "B · Les tests de reprise"],
        summary: [
          "Built and reviewed a responsive booking flow. The test report replays a double-click, a dropped reply and a retry.",
          "A réalisé et fait revoir un parcours responsive. Les tests rejouent un double clic, une réponse perdue et une nouvelle tentative.",
        ],
        facts: [
          ["Each test created only one booking record.", "Chaque test n’a créé qu’une seule réservation."],
          ["The dossier has no keyboard test results.", "Le dossier ne présente aucun résultat de test au clavier."],
        ],
      },
    ],
    options: [{ value: "a", label: ["Interview A", "Inviter A"] }, { value: "b", label: ["Interview B", "Inviter B"] }],
    expected: "b",
    headline: ["Two clicks. One booking.", "Deux clics. Une réservation."],
    explanation: [
      "A demonstrated an accessibility strength. B tested the exact launch risk you were asked to prioritize and measured the result.",
      "A a démontré un atout en accessibilité. B a testé le risque prioritaire du lancement et mesuré le résultat.",
    ],
  },
];
