// Heures en minutes depuis minuit : 600 = 10 h, 810 = 13 h 30.
export const START = '2026-12-21';
export const END = '2027-04-04';

const FULL = [[600, 780], [840, 1140]]; // 10 h-13 h, 14 h-19 h
const REST = ['2026-12-31', '2027-01-01'];
// Samedi ajouté pour finir l'ECAL le 5 février et poster le 6 : le dossier doit être reçu le 12.
const EXTRA = { '2027-01-30': [[600, 780]] };
export const windows = (d, wd) => {
  if (EXTRA[d]) return EXTRA[d];
  if (d < '2027-01-04') return d < '2026-12-27' || REST.includes(d) ? [] : FULL;
  return wd === 4 ? FULL : wd === 5 ? [[810, 1110]] : [];
};

// Dans l'ordre de travail. m = minutes prévues, due = dernier jour utile.
export const TASKS = [
  { id: 'ume4', sc: 'ume', n: 'Ex. 4', x: 'Nature morte au crayon', m: 660, due: '2027-02-01' },
  { id: 'ume3t', sc: 'ume', n: 'Ex. 3, texte', x: 'Le mot qui accompagne l’objet', m: 60, due: '2027-02-01' },
  { id: 'ume1', sc: 'ume', n: 'Ex. 1', x: 'Forgotten food', m: 720, due: '2027-02-01' },
  { id: 'ume2', sc: 'ume', n: 'Ex. 2', x: 'Make something better', m: 960, due: '2027-02-01' },
  { id: 'ume3p', sc: 'ume', n: 'Ex. 3, photo', x: 'La photo de l’objet 3D', m: 60, due: '2027-02-01' },
  { id: 'umel', sc: 'ume', n: 'Lettre', x: 'Lettre de motivation, 2 pages max', m: 240, due: '2027-02-01' },
  { id: 'umep', sc: 'ume', n: 'PDF final', x: 'Les 4 exercices en 9 pages max', m: 180, due: '2027-02-01' },
  { id: 'dae1', sc: 'dae', n: 'Sujet 1', x: 'The Gift of Time', m: 1440, due: '2027-02-28' },
  { id: 'dae2', sc: 'dae', n: 'Sujet 2', x: 'The secret', m: 1440, due: '2027-02-28' },
  { id: 'ecal1', sc: 'ecal', n: 'Dossier', x: 'Portfolio, objet et vidéo', m: 1440, due: '2027-02-06' },
  { id: 'dae3', sc: 'dae', n: 'Travaux 3D', x: '5 travaux perso, avec le process', m: 480, due: '2027-02-28' },
  { id: 'daep', sc: 'dae', n: 'PDF final', x: 'Tout réunir et envoyer sur Osiris', m: 480, due: '2027-02-28' }
];

export const COURSES = [
  { id: 'eng', n: 'English', wd: 1, from: '2027-01-04', s: 780, e: 960 },
  { id: 'dr1', n: 'Drawing 1', wd: 1, from: '2027-01-04', s: 990, e: 1170 },
  { id: 'wor', n: 'WordingLab', wd: 2, from: '2027-01-04', s: 780, e: 960 },
  { id: 'men', n: 'Mentoring', wd: 2, from: '2027-01-04', s: 990, e: 1170 },
  { id: 'his', n: 'History of Art', wd: 3, from: '2027-01-04', s: 540, e: 720 },
  { id: 'cre', n: 'Créa', wd: 3, from: '2027-01-04', s: 780, e: 1140 },
  { id: 'dr2', n: 'Drawing 2', wd: 5, from: '2027-01-04', s: 540, e: 720 }
];

// Dates officielles. open = ouverture, due = à rendre.
export const EVENTS = [
  { d: '2027-01-14', sc: 'ecal', k: 'due', n: 'Mail d’équivalence', x: 'Demande d’équivalence du bac, à inscription@ecal.ch' },
  { d: '2027-01-15', sc: 'ume', k: 'due', n: 'Inscription', x: 'Sur universityadmissions.se' },
  { d: '2027-01-18', sc: 'pcs', k: 'open', n: 'Ouverture des vœux', x: 'Sur Parcoursup' },
  { d: '2027-02-01', sc: 'ume', k: 'due', n: 'Exercices et lettre', x: 'Avec les preuves d’anglais et de nationalité' },
  { d: '2027-02-06', sc: 'ecal', k: 'due', n: 'Dossier à poster', x: 'Il doit être reçu à Renens le 12 févr. avant 16 h' },
  { d: '2027-02-11', sc: 'ecal', k: 'due', n: 'Inscription en ligne', x: 'Avec le paiement de 150 CHF' },
  { d: '2027-02-12', sc: 'ecal', k: 'due', n: 'Dossier reçu', x: 'À Renens, avant 16 h' },
  { d: '2027-02-28', sc: 'dae', k: 'due', n: 'Dossier complet', x: 'Sur Osiris, avant 23 h 59' },
  { d: '2027-03-11', sc: 'pcs', k: 'due', n: 'Derniers vœux', x: 'Dernier jour pour ajouter tes vœux en DN MADE' },
  { d: '2027-04-01', sc: 'pcs', k: 'due', n: 'Dossier confirmé', x: 'Dernier jour pour compléter et confirmer tes vœux' }
];
export const POINTS = ['2026-12-27', '2027-01-03', '2027-01-10', '2027-01-17', '2027-01-24', '2027-01-31', '2027-02-07', '2027-02-14', '2027-02-21'];

// État de départ : ce qui est déjà fait le 26 décembre.
export const SEED = {
  day: { t: 0, v: '2026-12-26' },
  'done:ume4@2026-12-26@960': { t: 0, v: { task: 'ume4', d: '2026-12-26', s: 960, e: 1200 } }
};

export const SCHOOLS = {
  ume: {
    n: 'Umeå', i: 'Um', sub: 'Industrial Design', url: 'https://www.umu.se/en/umea-institute-of-design/education/programmes/bachelor-programme-in-industrial-design-/admission/',
    todo: [
      ['D’ici le 15 janv., minuit', [
        'Inscris-toi sur universityadmissions.se et choisis le programme',
        'Garde ton numéro de candidature : il sert à nommer tes fichiers'
      ]],
      ['D’ici le 1er févr., minuit', [
        'Exercice 1, Forgotten food : 3 idées en croquis sur le même aliment, puis un croquis détaillé de la meilleure et 100 à 150 mots pour l’expliquer (3 pages max)',
        'Exercice 2, Make something better : refais un objet, un service ou une expérience pour une autre personne. 1 image du résultat, 2 du process, 100 à 150 mots (3 pages max)',
        'Exercice 3 : une photo d’un objet 3D fait main, avec un mot sur ton inspiration',
        'Exercice 4, nature morte : un repas avec bougie, bol, aliments et verre à moitié plein, dessiné au crayon sur papier blanc A4',
        'Facultatif : une œuvre libre, sur 1 page',
        'Réunis le tout en un seul PDF de 9 pages max, lisible sur écran, sans ton nom dessus. Dis où et comment tu as utilisé l’IA',
        'Lettre de motivation en PDF à part, 2 pages A4 max : qui tu es, tes études, tes jobs (même d’été), pourquoi le design industriel',
        'Nomme les deux fichiers avec ton numéro à 8 chiffres : 12345678.worksample et 12345678.motivationletter',
        'Dépose les deux sur le portail de l’école (lien sur sa page)',
        'Bac et relevés de notes sur universityadmissions.se',
        'Preuve de nationalité européenne, sinon 900 SEK de frais',
        'Preuve d’anglais : ton relevé du bac si ta LVA est l’anglais avec 10/20 ou plus'
      ]]
    ],
    know: ['Anglais : d’après universityadmissions.se, la LVA du bac compte (ou l’option LLCE anglais) si tu as 10/20 ou plus. Vérifie sur ton relevé, sinon il te faut un test.', 'Gratuit pour les Européens.', 'Tes documents en français n’ont pas besoin d’être traduits.', 'Si tu es présélectionné : entretien en ligne en mars. Résultats le 8 avril.']
  },
  dae: {
    n: 'Eindhoven', i: 'Ei', sub: 'Design Academy, Bachelor', url: 'https://www.designacademy.nl/page/5687/bachelor-admissions-how-to-apply',
    todo: [
      ['D’ici le 28 févr., 23 h 59', [
        'Crée ton compte Studielink, puis ton compte Osiris',
        'Ajoute ta photo de profil dans Osiris',
        'Remplis le formulaire de candidature avec ta motivation',
        'Sujet 1, The Gift of Time : recherche, essais et rendu final',
        'Sujet 2, The secret : recherche, essais et rendu final',
        'Au moins 5 travaux 3D perso avec recherche et process : du vrai volume, pas un rendu 3D',
        'Réunis tout dans un PDF : montre le process, pas la mise en page',
        'Envoie ta candidature dans Osiris'
      ]],
      ['Après l’envoi', [
        'Quand l’invitation arrive, ajoute-la à ton agenda avec le lien Teams',
        'Prépare 8 à 10 minutes de présentation pour l’entretien',
        'Montre d’abord les sujets, puis tes travaux 3D',
        'Choisis un endroit calme et teste ta connexion avant',
        'Connecte-toi sur Teams 15 minutes avant l’heure'
      ]]
    ],
    know: ['Test d’anglais obligatoire, même avec le bac français : résultat à mettre dans Osiris avant le 17 mai. Il n’est pas dans ce planning.', 'Aide au portfolio en ligne les 6 et 20 janvier et le 10 février, de 12 h à 13 h 30.', 'Entretien sur Teams, 15 minutes, du 15 au 19 mars. Pas de présélection avant.', 'Si tu as moins de 5 travaux 3D, un sujet au choix de plus les remplace.', 'Frais d’études : 2 771 € par an pour un Européen, plus 105 € par an de fonds de diplôme.', 'Résultats mi-avril.']
  },
  ecal: {
    n: 'ECAL', i: 'Ec', sub: 'Année préparatoire', url: 'https://ecal.ch/en/admissions/propedeutique/requirements-portfolio/',
    todo: [
      ['D’ici le 14 janv.', [
        'Mail à inscription@ecal.ch : demande d’équivalence du bac, avec diplôme, relevés et CV',
        'Dans le même mail, demande si ton année de DN MADE compte'
      ]],
      ['D’ici le 11 févr.', [
        'Inscription en ligne : CV, pièce d’identité, copie du bac',
        'Paie les 150 CHF, sinon l’inscription ne compte pas',
        'Formulaire de domicile, par poste ou par mail'
      ]],
      ['Reçu le 12 févr. avant 16 h', [
        'Ces règles sont celles du design industriel : vérifie que c’est la filière que tu choisis',
        'Un classeur A3, 42 × 29,7 × 3 cm au plus',
        '10 images de référence sur le design industriel, pas de ton travail',
        'Un portfolio de 20 pages max : tes projets, avec les volumes photographiés',
        'Un objet 3D fait par toi, qui tient dans une enveloppe A4 : montre le passage du croquis au volume',
        'Au 1er tour, l’objet est présenté dans un livret : croquis, essais, prototype, photos',
        'Une vidéo de motivation de 2 minutes max : envoie son lien (Vimeo, YouTube) à inscription@ecal.ch. Pas de clé USB',
        'Numérote chaque pièce, mets ton nom dessus, et ajoute une liste numérotée de tout',
        'Les travaux d’école ne doivent pas être la majorité. Indique le prof et le sujet dans la liste',
        'Envoie ton dossier à l’ECAL, à Renens : c’est la date de réception qui compte'
      ]],
      ['Ensuite', [
        'Prépare l’entretien, du 8 au 11 mars : tu y défends ton portfolio',
        'Si tu es retenu pour l’entretien, apporte l’objet 3D et son livret'
      ]]
    ],
    know: ['Résultats par courrier, fin mars.', 'Frais d’études hors canton de Vaud : 20 300 CHF par an, ou 8 120 CHF avec réduction.', 'Cours en français. Le certificat de français B2 ne concerne que les non-francophones.', 'Tu récupères ton dossier toi-même. L’ECAL ne le renvoie par la poste que si tu paies et si tu habites loin.', 'Graphisme, média et photo : classeur A3, portfolio de 25 pages, vidéo de 2 minutes sur clé USB. Beaux-arts et cinéma : voir le PDF « Guidelines 2027 » sur la page de l’école.']
  },
  pcs: {
    n: 'Parcoursup', i: 'Pa', sub: 'Plan B, tous les DN MADE', url: 'https://www.onisep.fr/orientation/l-enseignement-superieur/parcoursup-2027/parcoursup-2027-calendrier-et-etapes-de-la-procedure',
    todo: [
      ['Dès maintenant', [
        'Repère les DN MADE qui te plaisent sur la carte des formations Parcoursup',
        'Lis la fiche de chacun : attendus, critères, pièces demandées'
      ]],
      ['Du 18 janv. au 11 mars', [
        'Inscris-toi sur Parcoursup',
        'Ajoute tes vœux en DN MADE : 10 au plus, sans ordre de préférence'
      ]],
      ['D’ici le 1er avril', [
        'Lettre de motivation pour chaque formation qui en demande une',
        'Dépose les pièces demandées, un portfolio par exemple',
        'Confirme chaque vœu, sinon il n’est pas étudié'
      ]],
      ['Ensuite', [
        'Réponds aux propositions à partir du 1er juin',
        'Classe tes vœux en attente entre le 4 et le 7 juin'
      ]]
    ],
    know: ['Tu es en réorientation : Parcoursup te concerne pour entrer en 1re année.', 'Si tu n’as rien : phase complémentaire du 10 juin au 7 septembre.']
  }
};
