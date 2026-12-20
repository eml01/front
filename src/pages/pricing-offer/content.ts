/**
 * Client-facing copy for the public pricing offer page, in the three languages the campaign
 * speaks: French, English, Dutch.
 *
 * Deliberately hardcoded and not derived from accounting_features: the feature slugs in the
 * catalogue are internal names, and the wording below is the one signed off in the design.
 * Keep the order and the grouping in sync with "Page prix" in Claude Design.
 *
 * The language is chosen server side and arrives as offer.language, so the page, the mail and
 * the confirmation always speak the same language for a given account. See
 * PricingOfferLanguageService in V3: the admin's language wins over the department's.
 */
export type PackName = 'clockings' | 'basic' | 'standard' | 'pro';

export type Lang = 'fr' | 'en' | 'nl' | 'es';

export interface Copy {
  /** Label shown to the client. The api pack name stays the technical key. */
  packLabels: Record<PackName, string>;
  /** What each tier adds on top of the previous one. Packs are cumulative. */
  packFeatures: Record<PackName, string[]>;
  /**
   * Shown first in the Standard list, and only to Belgian accounts: the social secretariat is a
   * Belgian institution, so the line would puzzle a French or Spanish reader.
   */
  standardBelgiumFirst: string;
  /**
   * Shown crossed out at the end of a pack's list: what that pack does NOT include. A client
   * weighing a downgrade needs to see what they lose, and an absence is invisible.
   */
  packFeaturesStruck: Partial<Record<PackName, string[]>>;
  /** Card heading above the price: what we are proposing and that it can be changed. */
  /**
   * Kept but no longer rendered: the hero card was cut back to the pack, the total and what is
   * included. Restoring it is one line, which is why the four translations stay here.
   */
  heroPackLead: (pack: string) => string;
  /** Heading of each column in the "what Pro contains" section. */
  cumulativeColumns: Array<{ pack: PackName; title: string; subtitle: string }>;
  /** One-liner above the feature list of each card in the comparison grid. */
  packIntro: Record<PackName, string>;
  /** Client-facing names of the paid add-ons, keyed on the accounting_features slug. */
  boosterLabels: Record<string, string>;
  /** Hero blurb, per offered pack. Must stay true for the pack it describes. */
  packHeroBlurb: Record<PackName, string>;
  /** Third line of the hero card, per offered pack. */
  packHeroScope: Record<PackName, string>;
  /**
   * Opening line of the hero: what changes, with the company name when we have it. Spelled out
   * per language rather than assembled, because lowercasing the first letter after a prefix only
   * works in some of them.
   */
  heroIntro: (company: string) => string;
  /** Why now. Deliberately factual, no apology and no inflation excuse alone. */
  heroWhyNow: string;
  /** Month names for the effective date, and how the language assembles a full date. */
  months: string[];
  date: (day: number, month: string, year: string) => string;
  ui: Ui;
}

interface Ui {
  linkUnavailable: string;
  contactShyfter: string;
  seePlans: string;
  yourNewPlan: string;
  /** Eyebrow over the pack card, so the pack is named and not only priced. */
  yourNewPack: string;
  /** Warning shown before a downgrade is posted: what the client stands to lose, named. */
  downgradeTitle: (picked: string) => string;
  downgradeBody: (target: string, picked: string) => string;
  downgradeKeep: (target: string) => string;
  downgradeGo: (picked: string) => string;
  packTitle: (pack: string) => string;
  fromDate: (date: string) => string;
  heroTitle: string;
  /** The base rate in a sentence: the client is billed the total below, never this figure. */
  packBaseBilled: (pack: string, price: string) => string;
  yourTotalPerMonth: (total: string) => string;
  beyondIncluded: (price: string) => string;
  tooExpensive: string;
  theDetail: string;
  cumulativeLong: string;
  cumulativeShort: string;
  confirmHereAndDone: string;
  newRateApplies: (date: string) => string;
  recorded: string;
  confirmSwitchTo: (pack: string) => string;
  compareFour: string;
  advisedTitle: (pack: string) => string;
  advisedBody: (reasons: string) => string;
  choose: (pack: string) => string;
  yourPlan: string;
  whateverThePack: string;
  usersIncluded: (count: number) => string;
  beyondCount: (price: string) => string;
  boostersTitle: string;
  boostersBlurb: string;
  changePlan: string;
  pickThenConfirm: string;
  appliesOn: (date: string) => string;
  onYourNextInvoice: string;
  guaranteeNoDataLost: string;
  guaranteeBoosters: string;
  guaranteeUsers: (price: string) => string;
  guaranteeRevert: string;
  recap: string;
  packWithUsers: (pack: string, users: number) => string;
  usersTiers: (users: number, tiers: number, included: number) => string;
  monthlyTotal: string;
  perMonth: string;
  effectiveFrom: string;
  firstInvoiceFrom: (date: string) => string;
  nextInvoice: string;
  requestRecorded: string;
  requestRecordedLong: string;
  appliedOn: (date: string) => string;
  requestSent: string;
  confirmSwitch: (pack: string) => string;
  alreadyActive: string;
  thanksSoon: string;
  csmValidates: string;
  cantWait: string;
  openShyfter: string;
  backToPlans: string;
  confirmFailed: string;
  payingToday: (price: string) => string;
  optionsIncluded: string;
  usersIncludedShort: (count: number) => string;
  whatsIncluded: string;
  saving: string;
  everythingIn: (pack: string) => string;
  thePack: (pack: string) => string;
  allSuitsYou: string;
  ifTooMuch: string;
  notUsingAll: string;
  compareFourTail: string;
  advisedTail: string;
  popular: string;
  stayOn: (pack: string) => string;
  chooseWeAdjust: string;
  noFeesTail: string;
  nextInvoiceInline: string;
  byConfirming: (pack: string, applied: string) => string;
  extraUsersSuffix: string;
  vatFooter: (date: string) => string;
  terms: string;
}

const FR: Copy = {
  packLabels: { clockings: 'Pointage', basic: 'Basic', standard: 'Standard', pro: 'Pro' },
  packFeatures: {
    clockings: [
      'Pointage QR Code',
      'Géolocalisation',
      'Prise de photo',
      'Pauses automatiques',
      'Exports PDF et Excel',
      'App mobile et tablette',
    ],
    basic: [
      'Planning basique (semaine/service)',
      "Duplication d'horaires",
      'Gestion par section',
      'Congés et absences',
      'Remplacement IA (Smart Swap)',
      'Contrats et documents légaux',
    ],
    standard: [
      'Échange de shifts',
      'Planning avancé (jour/semaine/mois/service)',
      'IA avancé (planning, assistant, rapports)',
      "Modèles d'horaires",
      'Shyfter Drive sécurisé',
      'Intégrations de logiciels externes (paie, caisse, restaurant mgt)',
    ],
    pro: [
      "Droits d'accès personnalisables",
      'Règles de paie sur mesure',
      'Champs personnalisables',
      'Statistiques avancées',
      'MCP & API pour vos IA',
      'Gestion des tâches',
      'Exports de paie personnalisés',
      'Checklist',
      'Module Recrutement',
    ],
  },
  cumulativeColumns: [
    { pack: 'clockings', title: 'Depuis Pointage', subtitle: 'Le socle' },
    { pack: 'basic', title: 'Depuis Basic', subtitle: 'Planning et RH' },
    { pack: 'standard', title: 'Depuis Standard', subtitle: 'IA et intégrations' },
    { pack: 'pro', title: 'Spécifique à Pro', subtitle: 'Sur mesure et pilotage' },
  ],
  packIntro: {
    clockings: 'Pointage uniquement :',
    basic: 'Toutes les fonctionnalités du pack Pointage plus :',
    standard: 'Toutes les fonctionnalités du pack Basic plus :',
    pro: 'Toutes les fonctionnalités du pack Standard plus :',
  },
  boosterLabels: {
    attributes: 'Gestion des attributs',
    'check-in-out-at-work': 'Check In & Out at Work',
    dimona: 'Dimona',
    'daily-dimona': 'Dimona enregistrement journalier (ONSS)',
    'point-of-sale': 'Établissement supplémentaire',
  },
  packHeroBlurb: {
    clockings:
      "Pointage contient tout ce que vous utilisez aujourd'hui : badgeage QR code, géolocalisation, prise de photo, pauses automatiques, validation, app mobile et tablette, avec vos exports PDF et Excel.",
    basic:
      'Basic contient le pointage complet, le planning en vue semaine et service, les congés, les compétences, les sections, ainsi que les contrats et documents avec signature électronique.',
    standard:
      "Standard contient tout Basic, plus le planning avancé, les modèles d'horaire, l'échange de shifts, l'IA de planification, la connexion à votre secrétariat social et Shyfter Drive.",
    pro:
      "Pro contient tout Shyfter : planning avancé, pointage, IA, paie, intégrations et API. Nous vous plaçons sur cette formule pour qu'aucune fonctionnalité que vous utilisez aujourd'hui ne disparaisse.",
  },
  packHeroScope: {
    clockings: 'Tout le pointage, sans planning',
    basic: 'Pointage, planning et RH essentiels',
    standard: 'Pointage, planning avancé, IA et intégrations',
    pro: 'Toutes les fonctionnalités',
  },
  standardBelgiumFirst: 'Connexion et export vers votre secrétariat social',
  packFeaturesStruck: {
    basic: ['Connexion Secrétariat Social', 'Vue mois et jour sur les plannings'],
  },
  heroPackLead: (pack) => `Upgrade vers le pack ${pack} pour garder toutes vos fonctionnalités (vous pouvez changer 😉)`,
  heroIntro: (company) =>
    company
      ? `Pour ${company}, nous passons à un modèle plus simple : quatre packs, tout inclus, fini les options à la carte qui s'additionnent en bas de la facture.`
      : "Nous passons à un modèle plus simple : quatre packs, tout inclus, fini les options à la carte qui s'additionnent en bas de la facture.",
  heroWhyNow:
    "Cela fait trois ans que nous n'avions pas ajusté nos tarifs, malgré une inflation cumulée en zone euro de plus de 9 % sur la période. Nous le faisons aujourd'hui avec un objectif : continuer à investir dans la plateforme, dans l'IA, dans tout ce qui vous fait gagner du temps au quotidien. Rien que sur ces trois années, nous avons livré des dizaines d'améliorations que vous utilisez sans doute déjà.",
  months: [
    'janvier',
    'février',
    'mars',
    'avril',
    'mai',
    'juin',
    'juillet',
    'août',
    'septembre',
    'octobre',
    'novembre',
    'décembre',
  ],
  // French writes the first of the month as "1er", every other day as a bare number.
  date: (d, month, year) => `${d === 1 ? '1er' : d} ${month} ${year}`,
  ui: {
    linkUnavailable: 'Lien indisponible',
    contactShyfter: 'Contacter Shyfter',
    seePlans: 'Voir les formules',
    yourNewPlan: 'Votre nouvelle formule',
    yourNewPack: 'Votre nouveau pack',
    downgradeTitle: (picked) => `Passer sur le pack ${picked} ?`,
    downgradeBody: (target, picked) =>
      `Nous vous avons placé sur le pack ${target} pour qu'aucune fonctionnalité que vous utilisez aujourd'hui ne disparaisse. En choisissant ${picked}, vous risquez de perdre :`,
    downgradeKeep: (target) => `Garder le pack ${target}`,
    downgradeGo: (picked) => `Continuer vers ${picked}`,
    packTitle: (pack) => `Pack ${pack}`,
    fromDate: (date) => `À partir du ${date}`,
    heroTitle: 'Votre abonnement Shyfter évolue.',
    packBaseBilled: (pack, price) =>
      `Le pack ${pack} de base est facturé ${price} par mois, hors utilisateurs supplémentaires et Boosters. Le montant exact figure sur votre facture.`,
    yourTotalPerMonth: (total) => `Votre total : ${total} par mois`,
    beyondIncluded: (price) => `Au-delà, ${price} par palier de 10 utilisateurs`,
    tooExpensive: 'Trop cher ?',
    theDetail: 'Le détail',
    cumulativeLong:
      "Les packs sont cumulatifs : chaque niveau reprend l'intégralité du précédent. Les fonctionnalités sont verrouillées par pack, il n'est pas possible d'ajouter une fonctionnalité d'un pack supérieur. Seuls les Boosters s'ajoutent en option, quel que soit le pack.",
    cumulativeShort:
      "Les fonctionnalités sont verrouillées par pack. Seuls les Boosters s'ajoutent en option, quel que soit le pack. Les formules supérieures sont détaillées plus bas.",
    confirmHereAndDone: "Confirmez ici et c'est réglé, rien d'autre à faire.",
    newRateApplies: (date) =>
      ` Le nouveau tarif s'appliquera sur votre première facture émise à partir du ${date}.`,
    recorded: 'Merci, c’est enregistré',
    confirmSwitchTo: (pack) => `Super, je confirme le passage au pack ${pack}`,
    compareFour:
      'Comparez les quatre formules, choisissez celle qui correspond à votre usage réel, et nous ajustons',
    advisedTitle: (pack) => `D’après votre usage, le pack ${pack} pourrait vous suffire`,
    advisedBody: (reasons) =>
      `Nous avons regardé ce que vous utilisez réellement depuis trois mois${reasons}. À vous de`,
    choose: (pack) => `Choisir ${pack}`,
    yourPlan: 'Votre formule',
    whateverThePack: 'Quel que soit le pack,',
    usersIncluded: (count) => `${count} utilisateurs sont inclus`,
    beyondCount: (price) => `${price} par palier de 10 utilisateurs`,
    boostersTitle: 'Boosters',
    boostersBlurb:
      'En option sur les quatre packs, facturés séparément. Vos Boosters actifs restent inchangés.',
    changePlan: 'Changer de formule',
    pickThenConfirm: "Sélectionnez une formule ci-dessus, puis confirmez ici. Le changement s'applique",
    appliesOn: (date) => ` sur votre première facture émise à partir du ${date}`,
    onYourNextInvoice: ' sur votre prochaine facture',
    guaranteeNoDataLost: "Aucune donnée n'est supprimée en changeant de pack",
    guaranteeBoosters: 'Vos Boosters actifs restent inchangés',
    guaranteeUsers: (price) => `${price} par palier de 10 utilisateurs`,
    guaranteeRevert: 'Vous pouvez changer de pack en cours de route, quand vous voulez',
    recap: 'Récapitulatif',
    packWithUsers: (pack, users) => `Pack ${pack} (${users} utilisateurs inclus)`,
    usersTiers: (users, tiers, included) =>
      `${users} utilisateurs, soit ${tiers} palier(s) de 10 au-delà des ${included} inclus`,
    monthlyTotal: 'Total mensuel',
    perMonth: '/ mois',
    effectiveFrom: "Prise d'effet",
    firstInvoiceFrom: (date) => `Votre première facture émise à partir du ${date}`,
    nextInvoice: 'Votre prochaine facture',
    requestRecorded: 'Demande enregistrée',
    requestRecordedLong:
      'Demande enregistrée. Votre Customer Success Manager valide le changement sous 24 h ouvrées.',
    appliedOn: (date) => `, appliqué sur votre première facture émise à partir du ${date}`,
    requestSent: 'Demande envoyée',
    confirmSwitch: (pack) => `Confirmer le passage au pack ${pack}`,
    alreadyActive: 'Votre nouvelle formule est déjà active. Pour en changer, écrivez à',
    thanksSoon: 'Merci de continuer à nous faire confiance 😍',
    csmValidates:
      'Nous sommes vraiment heureux que vous poursuiviez l\'aventure avec nous. Votre Customer Success Manager valide le changement sous 24 h ouvrées, et vous venez de recevoir un mail de confirmation.',
    cantWait: 'Et nous avons hâte de vous montrer ce que nous préparons pour les prochains mois.',
    openShyfter: 'Ouvrir Shyfter',
    backToPlans: 'Revenir aux formules',
    confirmFailed: "Nous n'avons pas pu enregistrer votre choix. Réessayez ou contactez-nous.",
    payingToday: (price) => `Votre dernière facture était de ${price} HTVA`,
    optionsIncluded: ', options et utilisateurs compris',
    usersIncludedShort: (count) => `${count} utilisateurs inclus`,
    whatsIncluded: 'Ce qui est inclus',
    saving: 'Enregistrement…',
    everythingIn: (pack) => `Tout ce que contient ${pack}`,
    thePack: (pack) => `Le pack ${pack}`,
    allSuitsYou: 'Tout vous convient ?',
    ifTooMuch: "Si c'est trop",
    notUsingAll: "Si vous n'utilisez pas tout, vous ne payez pas tout.",
    compareFourTail: 'votre abonnement.',
    advisedTail: 'juger, vous connaissez vos besoins mieux que nos statistiques.',
    popular: 'Populaire',
    stayOn: (pack) => `Rester sur ${pack}`,
    chooseWeAdjust: 'Choisissez, nous ajustons.',
    noFeesTail: ', sans frais de dossier et sans interruption de service.',
    nextInvoiceInline: ' sur votre facture suivante',
    byConfirming: (pack, applied) => `En confirmant, vous demandez le passage au pack ${pack}${applied}.`,
    extraUsersSuffix: 'supplémentaires.',
    vatFooter: (date) => `Prix hors TVA. Grille tarifaire en vigueur${date}.`,
    terms: 'Conditions générales de vente',
  },
};

const EN: Copy = {
  packLabels: { clockings: 'Clocking', basic: 'Basic', standard: 'Standard', pro: 'Pro' },
  packFeatures: {
    clockings: [
      'QR code clocking',
      'Geolocation',
      'Photo capture',
      'Automatic breaks',
      'PDF and Excel exports',
      'Mobile and tablet app',
    ],
    basic: [
      'Basic scheduling (week/service)',
      'Schedule duplication',
      'Management by section',
      'Leave and absences',
      'AI replacement (Smart Swap)',
      'Contracts and legal documents',
    ],
    standard: [
      'Shift swap',
      'Advanced scheduling (day/week/month/service)',
      'Advanced AI (scheduling, assistant, reports)',
      'Schedule templates',
      'Secure Shyfter Drive',
      'Third-party integrations (payroll, POS, restaurant mgt)',
    ],
    pro: [
      'Customisable access rights',
      'Bespoke pay rules',
      'Custom fields',
      'Advanced statistics',
      'MCP & API for your AI',
      'Task management',
      'Custom payroll exports',
      'Checklist',
      'Recruitment module',
    ],
  },
  cumulativeColumns: [
    { pack: 'clockings', title: 'From Clocking', subtitle: 'The foundation' },
    { pack: 'basic', title: 'From Basic', subtitle: 'Scheduling and HR' },
    { pack: 'standard', title: 'From Standard', subtitle: 'AI and integrations' },
    { pack: 'pro', title: 'Specific to Pro', subtitle: 'Bespoke and steering' },
  ],
  packIntro: {
    clockings: 'Clocking only:',
    basic: 'Everything in Clocking plus:',
    standard: 'Everything in Basic plus:',
    pro: 'Everything in Standard plus:',
  },
  boosterLabels: {
    attributes: 'Attributes management',
    'check-in-out-at-work': 'Check In & Out at Work',
    dimona: 'Dimona',
    'daily-dimona': 'Dimona daily registration (ONSS)',
    'point-of-sale': 'Additional establishment',
  },
  packHeroBlurb: {
    clockings:
      'Clocking contains everything you use today: QR code badging, geolocation, photo capture, automatic breaks, validation, mobile and tablet app, with your PDF and Excel exports.',
    basic:
      'Basic contains full clocking, week and service scheduling, leave, skills, sections, along with contracts and documents with electronic signature.',
    standard:
      'Standard contains all of Basic, plus advanced scheduling, schedule templates, shift swap, scheduling AI, the connection to your payroll office and Shyfter Drive.',
    pro:
      'Pro contains all of Shyfter: advanced scheduling, clocking, AI, payroll, integrations and API. We are placing you on this plan so that nothing you use today disappears.',
  },
  packHeroScope: {
    clockings: 'All of clocking, no scheduling',
    basic: 'Clocking, scheduling and essential HR',
    standard: 'Clocking, advanced scheduling, AI and integrations',
    pro: 'Every feature',
  },
  standardBelgiumFirst: 'Connection and export to your payroll office',
  packFeaturesStruck: {
    basic: ['Payroll office connection', 'Month and day schedule views'],
  },
  heroPackLead: (pack) => `Upgrade to the ${pack} pack to keep all your features (you can change 😉)`,
  heroIntro: (company) =>
    company
      ? `For ${company}, we are moving to a simpler model: four packs, everything included, no more a la carte options adding up at the bottom of the invoice.`
      : 'We are moving to a simpler model: four packs, everything included, no more a la carte options adding up at the bottom of the invoice.',
  heroWhyNow:
    'We had not adjusted our prices in three years, despite cumulative euro area inflation of more than 9% over the period. We are doing it now with one goal: to keep investing in the platform, in AI, in everything that saves you time day to day. Over those three years alone we shipped dozens of improvements you are probably already using.',
  months: [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ],
  date: (d, month, year) => `${d} ${month} ${year}`,
  ui: {
    linkUnavailable: 'Link unavailable',
    contactShyfter: 'Contact Shyfter',
    seePlans: 'See the plans',
    yourNewPlan: 'Your new plan',
    yourNewPack: 'Your new pack',
    downgradeTitle: (picked) => `Switch to the ${picked} pack?`,
    downgradeBody: (target, picked) =>
      `We placed you on the ${target} pack so that nothing you use today disappears. By choosing ${picked}, you risk losing:`,
    downgradeKeep: (target) => `Keep the ${target} pack`,
    downgradeGo: (picked) => `Continue to ${picked}`,
    packTitle: (pack) => `${pack} pack`,
    fromDate: (date) => `From ${date}`,
    heroTitle: 'Your Shyfter subscription is changing.',
    packBaseBilled: (pack, price) =>
      `The base ${pack} pack is billed ${price} per month, excluding extra users and Boosters. The exact amount is on your invoice.`,
    yourTotalPerMonth: (total) => `Your total: ${total} per month`,
    beyondIncluded: (price) => `Beyond that, ${price} per tier of 10 users`,
    tooExpensive: 'Too expensive?',
    theDetail: 'The detail',
    cumulativeLong:
      'The packs are cumulative: each level contains all of the previous one. Features are locked per pack, you cannot add a single feature from a higher pack. Only Boosters are added as options, whichever pack you are on.',
    cumulativeShort:
      'Features are locked per pack. Only Boosters are added as options, whichever pack you are on. The higher plans are detailed further down.',
    confirmHereAndDone: 'Confirm here and it is settled, nothing else to do.',
    newRateApplies: (date) => ` The new rate will apply on your first invoice issued on or after ${date}.`,
    recorded: 'Thank you, it is recorded',
    confirmSwitchTo: (pack) => `Great, I confirm the move to ${pack}`,
    compareFour:
      'Compare the four plans, pick the one that matches how you really use Shyfter, and we adjust',
    advisedTitle: (pack) => `Based on your usage, ${pack} might be enough`,
    advisedBody: (reasons) => `We looked at what you actually use over the last three months${reasons}. It is`,
    choose: (pack) => `Choose ${pack}`,
    yourPlan: 'Your plan',
    whateverThePack: 'Whichever pack you choose,',
    usersIncluded: (count) => `${count} users are included`,
    beyondCount: (price) => `${price} per tier of 10 users`,
    boostersTitle: 'Boosters',
    boostersBlurb:
      'Optional on all four packs, billed separately. Your active Boosters stay unchanged.',
    changePlan: 'Change plan',
    pickThenConfirm: 'Pick a plan above, then confirm here. The change applies',
    appliesOn: (date) => ` on your first invoice issued on or after ${date}`,
    onYourNextInvoice: ' on your next invoice',
    guaranteeNoDataLost: 'No data is deleted when you change pack',
    guaranteeBoosters: 'Your active Boosters stay unchanged',
    guaranteeUsers: (price) => `${price} per tier of 10 users`,
    guaranteeRevert: 'You can change pack along the way, whenever you want',
    recap: 'Summary',
    packWithUsers: (pack, users) => `${pack} pack (${users} users included)`,
    usersTiers: (users, tiers, included) =>
      `${users} users, so ${tiers} tier(s) of 10 beyond the ${included} included`,
    monthlyTotal: 'Monthly total',
    perMonth: '/ month',
    effectiveFrom: 'Takes effect',
    firstInvoiceFrom: (date) => `Your first invoice issued on or after ${date}`,
    nextInvoice: 'Your next invoice',
    requestRecorded: 'Request recorded',
    requestRecordedLong:
      'Request recorded. Your Customer Success Manager validates the change within 24 working hours.',
    appliedOn: (date) => `, applied on your first invoice issued on or after ${date}`,
    requestSent: 'Request sent',
    confirmSwitch: (pack) => `Confirm the move to ${pack}`,
    alreadyActive: 'Your new plan is already active. To change it, write to',
    thanksSoon: 'Thank you for keeping your trust in us 😍',
    csmValidates:
      'We are genuinely glad you are staying with us. Your Customer Success Manager validates the change within 24 working hours, and a confirmation email has just been sent to you.',
    cantWait: 'And we cannot wait to show you what we are preparing for the coming months.',
    openShyfter: 'Open Shyfter',
    backToPlans: 'Back to the plans',
    confirmFailed: 'We could not record your choice. Try again or get in touch.',
    payingToday: (price) => `Your last invoice was ${price} excluding VAT`,
    optionsIncluded: ', options and users included',
    usersIncludedShort: (count) => `${count} users included`,
    whatsIncluded: 'What is included',
    saving: 'Saving…',
    everythingIn: (pack) => `Everything ${pack} contains`,
    thePack: (pack) => `The ${pack} pack`,
    allSuitsYou: 'Happy with all of it?',
    ifTooMuch: 'If it is too much',
    notUsingAll: 'If you do not use everything, you do not pay for everything.',
    compareFourTail: 'your subscription.',
    advisedTail: 'judge, you know your needs better than our statistics do.',
    popular: 'Popular',
    stayOn: (pack) => `Stay on ${pack}`,
    chooseWeAdjust: 'Choose, we adjust.',
    noFeesTail: ', with no admin fee and no interruption of service.',
    nextInvoiceInline: ' on your following invoice',
    byConfirming: (pack, applied) => `By confirming, you request the move to ${pack}${applied}.`,
    extraUsersSuffix: 'more.',
    vatFooter: (date) => `Prices excluding VAT. Price list in force${date}.`,
    terms: 'Terms and conditions',
  },
};

const NL: Copy = {
  packLabels: { clockings: 'Tijdsregistratie', basic: 'Basic', standard: 'Standard', pro: 'Pro' },
  packFeatures: {
    clockings: [
      'Tijdsregistratie via QR-code',
      'Geolocatie',
      'Foto bij registratie',
      'Automatische pauzes',
      'PDF- en Excel-exports',
      'Mobiele app en tablet',
    ],
    basic: [
      'Basisplanning (week/service)',
      'Uurroosters dupliceren',
      'Beheer per sectie',
      'Vakantie en afwezigheden',
      'AI-vervanging (Smart Swap)',
      'Contracten en wettelijke documenten',
    ],
    standard: [
      'Shifts ruilen',
      'Geavanceerde planning (dag/week/maand/service)',
      'Geavanceerde AI (planning, assistent, rapporten)',
      'Uurroostermodellen',
      'Beveiligde Shyfter Drive',
      'Integraties met externe software (loon, kassa, restaurantbeheer)',
    ],
    pro: [
      'Aanpasbare toegangsrechten',
      'Loonregels op maat',
      'Aanpasbare velden',
      'Geavanceerde statistieken',
      'MCP & API voor uw AI',
      'Takenbeheer',
      'Aangepaste loonexports',
      'Checklist',
      'Recruteringsmodule',
    ],
  },
  cumulativeColumns: [
    { pack: 'clockings', title: 'Vanaf Tijdsregistratie', subtitle: 'De basis' },
    { pack: 'basic', title: 'Vanaf Basic', subtitle: 'Planning en HR' },
    { pack: 'standard', title: 'Vanaf Standard', subtitle: 'AI en integraties' },
    { pack: 'pro', title: 'Specifiek voor Pro', subtitle: 'Op maat en opvolging' },
  ],
  packIntro: {
    clockings: 'Enkel tijdsregistratie:',
    basic: 'Alles uit Tijdsregistratie plus:',
    standard: 'Alles uit Basic plus:',
    pro: 'Alles uit Standard plus:',
  },
  boosterLabels: {
    attributes: 'Beheer van attributen',
    'check-in-out-at-work': 'Check In & Out at Work',
    dimona: 'Dimona',
    'daily-dimona': 'Dimona dagelijkse aangifte (RSZ)',
    'point-of-sale': 'Bijkomende vestiging',
  },
  packHeroBlurb: {
    clockings:
      'Tijdsregistratie bevat alles wat u vandaag gebruikt: badgen via QR-code, geolocatie, foto bij registratie, automatische pauzes, validatie, mobiele app en tablet, met uw PDF- en Excel-exports.',
    basic:
      'Basic bevat de volledige tijdsregistratie, de planning in week- en serviceweergave, vakantie, competenties, secties, en ook contracten en documenten met elektronische ondertekening.',
    standard:
      'Standard bevat alles uit Basic, plus de geavanceerde planning, uurroostermodellen, shifts ruilen, planningsAI, de koppeling met uw sociaal secretariaat en Shyfter Drive.',
    pro:
      'Pro bevat heel Shyfter: geavanceerde planning, tijdsregistratie, AI, loon, integraties en API. Wij zetten u op deze formule zodat geen enkele functie die u vandaag gebruikt verdwijnt.',
  },
  packHeroScope: {
    clockings: 'Alle tijdsregistratie, geen planning',
    basic: 'Tijdsregistratie, planning en essentiële HR',
    standard: 'Tijdsregistratie, geavanceerde planning, AI en integraties',
    pro: 'Alle functies',
  },
  standardBelgiumFirst: 'Koppeling en export naar uw sociaal secretariaat',
  packFeaturesStruck: {
    basic: ['Koppeling sociaal secretariaat', 'Maand- en dagweergave van de planning'],
  },
  heroPackLead: (pack) => `Upgrade naar het pakket ${pack} om al uw functies te behouden (u kunt wijzigen 😉)`,
  heroIntro: (company) =>
    company
      ? `Voor ${company} gaan wij over naar een eenvoudiger model: vier pakketten, alles inbegrepen, geen losse opties meer die onderaan de factuur oplopen.`
      : 'Wij gaan over naar een eenvoudiger model: vier pakketten, alles inbegrepen, geen losse opties meer die onderaan de factuur oplopen.',
  heroWhyNow:
    'Wij hadden onze tarieven al drie jaar niet aangepast, ondanks een cumulatieve inflatie van meer dan 9% in de eurozone over dezelfde periode. Wij doen het nu met één doel: blijven investeren in het platform, in AI, in alles wat u dagelijks tijd bespaart. Alleen al in die drie jaar hebben wij tientallen verbeteringen opgeleverd die u waarschijnlijk al gebruikt.',
  months: [
    'januari',
    'februari',
    'maart',
    'april',
    'mei',
    'juni',
    'juli',
    'augustus',
    'september',
    'oktober',
    'november',
    'december',
  ],
  date: (d, month, year) => `${d} ${month} ${year}`,
  ui: {
    linkUnavailable: 'Link niet beschikbaar',
    contactShyfter: 'Contacteer Shyfter',
    seePlans: 'Bekijk de formules',
    yourNewPlan: 'Uw nieuwe formule',
    yourNewPack: 'Uw nieuwe pakket',
    downgradeTitle: (picked) => `Overstappen naar het pakket ${picked}?`,
    downgradeBody: (target, picked) =>
      `Wij hebben u op het pakket ${target} geplaatst zodat niets van wat u vandaag gebruikt verdwijnt. Als u ${picked} kiest, riskeert u het volgende te verliezen:`,
    downgradeKeep: (target) => `Pakket ${target} behouden`,
    downgradeGo: (picked) => `Doorgaan naar ${picked}`,
    packTitle: (pack) => `Pakket ${pack}`,
    fromDate: (date) => `Vanaf ${date}`,
    heroTitle: 'Uw Shyfter-abonnement verandert.',
    packBaseBilled: (pack, price) =>
      `Het basispakket ${pack} wordt gefactureerd aan ${price} per maand, exclusief extra gebruikers en Boosters. Het exacte bedrag staat op uw factuur.`,
    yourTotalPerMonth: (total) => `Uw totaal: ${total} per maand`,
    beyondIncluded: (price) => `Daarboven ${price} per schijf van 10 gebruikers`,
    tooExpensive: 'Te duur?',
    theDetail: 'Het detail',
    cumulativeLong:
      'De pakketten zijn cumulatief: elk niveau bevat het volledige vorige. Functies zitten vast per pakket, u kunt geen losse functie uit een hoger pakket toevoegen. Enkel Boosters komen er als optie bij, welk pakket u ook heeft.',
    cumulativeShort:
      'Functies zitten vast per pakket. Enkel Boosters komen er als optie bij, welk pakket u ook heeft. De hogere formules staan verder op deze pagina.',
    confirmHereAndDone: 'Bevestig hier en het is geregeld, u hoeft niets anders te doen.',
    newRateApplies: (date) =>
      ` Het nieuwe tarief geldt op uw eerste factuur die vanaf ${date} wordt opgemaakt.`,
    recorded: 'Bedankt, het is geregistreerd',
    confirmSwitchTo: (pack) => `Prima, ik bevestig de overgang naar ${pack}`,
    compareFour:
      'Vergelijk de vier formules, kies die bij uw echte gebruik past, en wij passen aan',
    advisedTitle: (pack) => `Op basis van uw gebruik zou ${pack} kunnen volstaan`,
    advisedBody: (reasons) => `Wij hebben bekeken wat u de afgelopen drie maanden echt gebruikt${reasons}. Aan u om`,
    choose: (pack) => `Kies ${pack}`,
    yourPlan: 'Uw formule',
    whateverThePack: 'Welk pakket u ook kiest,',
    usersIncluded: (count) => `${count} gebruikers zijn inbegrepen`,
    beyondCount: (price) => `${price} per schijf van 10 gebruikers`,
    boostersTitle: 'Boosters',
    boostersBlurb:
      'Optioneel bij alle vier de pakketten, apart gefactureerd. Uw actieve Boosters blijven ongewijzigd.',
    changePlan: 'Formule wijzigen',
    pickThenConfirm: 'Kies hierboven een formule en bevestig hier. De wijziging geldt',
    appliesOn: (date) => ` op uw eerste factuur die vanaf ${date} wordt opgemaakt`,
    onYourNextInvoice: ' op uw volgende factuur',
    guaranteeNoDataLost: 'Er wordt geen enkel gegeven verwijderd bij een pakketwijziging',
    guaranteeBoosters: 'Uw actieve Boosters blijven ongewijzigd',
    guaranteeUsers: (price) => `${price} per schijf van 10 gebruikers`,
    guaranteeRevert: 'U kunt onderweg van pakket wisselen, wanneer u wilt',
    recap: 'Overzicht',
    packWithUsers: (pack, users) => `Pakket ${pack} (${users} gebruikers inbegrepen)`,
    usersTiers: (users, tiers, included) =>
      `${users} gebruikers, dus ${tiers} schijf/schijven van 10 boven de ${included} inbegrepen`,
    monthlyTotal: 'Maandtotaal',
    perMonth: '/ maand',
    effectiveFrom: 'Ingangsdatum',
    firstInvoiceFrom: (date) => `Uw eerste factuur die vanaf ${date} wordt opgemaakt`,
    nextInvoice: 'Uw volgende factuur',
    requestRecorded: 'Aanvraag geregistreerd',
    requestRecordedLong:
      'Aanvraag geregistreerd. Uw Customer Success Manager valideert de wijziging binnen 24 werkuren.',
    appliedOn: (date) => `, toegepast op uw eerste factuur die vanaf ${date} wordt opgemaakt`,
    requestSent: 'Aanvraag verzonden',
    confirmSwitch: (pack) => `Overgang naar ${pack} bevestigen`,
    alreadyActive: 'Uw nieuwe formule is al actief. Om ze te wijzigen, schrijf naar',
    thanksSoon: 'Bedankt dat u ons blijft vertrouwen 😍',
    csmValidates:
      'Wij zijn echt blij dat u met ons verdergaat. Uw Customer Success Manager valideert de wijziging binnen 24 werkuren, en u heeft net een bevestigingsmail ontvangen.',
    cantWait: 'En wij kunnen niet wachten om u te tonen wat wij de komende maanden voorbereiden.',
    openShyfter: 'Shyfter openen',
    backToPlans: 'Terug naar de formules',
    confirmFailed: 'Wij konden uw keuze niet registreren. Probeer opnieuw of neem contact op.',
    payingToday: (price) => `Uw laatste factuur bedroeg ${price} excl. btw`,
    optionsIncluded: ', opties en gebruikers inbegrepen',
    usersIncludedShort: (count) => `${count} gebruikers inbegrepen`,
    whatsIncluded: 'Wat is inbegrepen',
    saving: 'Opslaan…',
    everythingIn: (pack) => `Alles wat ${pack} bevat`,
    thePack: (pack) => `Het pakket ${pack}`,
    allSuitsYou: 'Bevalt alles u?',
    ifTooMuch: 'Als het te veel is',
    notUsingAll: 'Gebruikt u niet alles, dan betaalt u ook niet alles.',
    compareFourTail: 'uw abonnement.',
    advisedTail: 'u om te beoordelen, u kent uw behoeften beter dan onze statistieken.',
    popular: 'Populair',
    stayOn: (pack) => `Op ${pack} blijven`,
    chooseWeAdjust: 'Kies, wij passen aan.',
    noFeesTail: ', zonder dossierkosten en zonder onderbreking van de dienst.',
    nextInvoiceInline: ' op uw volgende factuur',
    byConfirming: (pack, applied) => `Door te bevestigen vraagt u de overgang naar ${pack}${applied}.`,
    extraUsersSuffix: 'extra.',
    vatFooter: (date) => `Prijzen excl. btw. Geldende tarieflijst${date}.`,
    terms: 'Algemene voorwaarden',
  },
};

const ES: Copy = {
  packLabels: { clockings: 'Fichaje', basic: 'Basic', standard: 'Standard', pro: 'Pro' },
  packFeatures: {
    clockings: [
      'Fichaje por código QR',
      'Geolocalización',
      'Captura de foto',
      'Pausas automáticas',
      'Exportaciones PDF y Excel',
      'App móvil y tablet',
    ],
    basic: [
      'Planificación básica (semana/servicio)',
      'Duplicación de horarios',
      'Gestión por sección',
      'Vacaciones y ausencias',
      'Sustitución con IA (Smart Swap)',
      'Contratos y documentos legales',
    ],
    standard: [
      'Intercambio de turnos',
      'Planificación avanzada (día/semana/mes/servicio)',
      'IA avanzada (planificación, asistente, informes)',
      'Plantillas de horarios',
      'Shyfter Drive seguro',
      'Integraciones con software externo (nóminas, TPV, gestión de restaurantes)',
    ],
    pro: [
      'Permisos de acceso personalizables',
      'Reglas de nómina a medida',
      'Campos personalizables',
      'Estadísticas avanzadas',
      'MCP y API para su IA',
      'Gestión de tareas',
      'Exportaciones de nómina personalizadas',
      'Checklist',
      'Módulo de Reclutamiento',
    ],
  },
  cumulativeColumns: [
    { pack: 'clockings', title: 'Desde Fichaje', subtitle: 'La base' },
    { pack: 'basic', title: 'Desde Basic', subtitle: 'Planificación y RRHH' },
    { pack: 'standard', title: 'Desde Standard', subtitle: 'IA e integraciones' },
    { pack: 'pro', title: 'Específico de Pro', subtitle: 'A medida y seguimiento' },
  ],
  packIntro: {
    clockings: 'Solo fichaje:',
    basic: 'Todo lo del pack Fichaje más:',
    standard: 'Todo lo del pack Basic más:',
    pro: 'Todo lo del pack Standard más:',
  },
  boosterLabels: {
    attributes: 'Gestión de atributos',
    'check-in-out-at-work': 'Check In & Out at Work',
    dimona: 'Dimona',
    'daily-dimona': 'Dimona registro diario (ONSS)',
    'point-of-sale': 'Establecimiento adicional',
  },
  packHeroBlurb: {
    clockings:
      'Fichaje contiene todo lo que usa hoy: fichaje por código QR, geolocalización, captura de foto, pausas automáticas, validación, app móvil y tablet, con sus exportaciones PDF y Excel.',
    basic:
      'Basic contiene el fichaje completo, la planificación en vista semana y servicio, las vacaciones, las competencias, las secciones, y también los contratos y documentos con firma electrónica.',
    standard:
      'Standard contiene todo Basic, más la planificación avanzada, las plantillas de horarios, el intercambio de turnos, la IA de planificación, la conexión con su gestoría y Shyfter Drive.',
    pro:
      'Pro contiene todo Shyfter: planificación avanzada, fichaje, IA, nóminas, integraciones y API. Le colocamos en este plan para que no desaparezca ninguna funcionalidad que use hoy.',
  },
  packHeroScope: {
    clockings: 'Todo el fichaje, sin planificación',
    basic: 'Fichaje, planificación y RRHH esenciales',
    standard: 'Fichaje, planificación avanzada, IA e integraciones',
    pro: 'Todas las funcionalidades',
  },
  standardBelgiumFirst: 'Conexión y exportación a su gestoría',
  packFeaturesStruck: {
    basic: ['Conexión con la gestoría', 'Vistas mes y día de la planificación'],
  },
  heroPackLead: (pack) => `Pase al pack ${pack} para conservar todas sus funcionalidades (puede cambiar 😉)`,
  heroIntro: (company) =>
    company
      ? `Para ${company}, pasamos a un modelo más sencillo: cuatro packs, todo incluido, se acabaron las opciones sueltas que se suman al final de la factura.`
      : 'Pasamos a un modelo más sencillo: cuatro packs, todo incluido, se acabaron las opciones sueltas que se suman al final de la factura.',
  heroWhyNow:
    'Llevábamos tres años sin ajustar nuestras tarifas, a pesar de una inflación acumulada en la zona euro de más del 9% en ese periodo. Lo hacemos ahora con un objetivo: seguir invirtiendo en la plataforma, en la IA, en todo lo que le hace ganar tiempo cada día. Solo en esos tres años hemos entregado decenas de mejoras que probablemente ya utiliza.',
  months: [
    'enero',
    'febrero',
    'marzo',
    'abril',
    'mayo',
    'junio',
    'julio',
    'agosto',
    'septiembre',
    'octubre',
    'noviembre',
    'diciembre',
  ],
  // Spanish writes a date as "1 de septiembre de 2026".
  date: (d, month, year) => `${d} de ${month} de ${year}`,
  ui: {
    linkUnavailable: 'Enlace no disponible',
    contactShyfter: 'Contactar con Shyfter',
    seePlans: 'Ver los planes',
    yourNewPlan: 'Su nuevo plan',
    yourNewPack: 'Su nuevo pack',
    downgradeTitle: (picked) => `¿Pasar al pack ${picked}?`,
    downgradeBody: (target, picked) =>
      `Le hemos asignado el pack ${target} para que nada de lo que usa hoy desaparezca. Al elegir ${picked}, corre el riesgo de perder:`,
    downgradeKeep: (target) => `Mantener el pack ${target}`,
    downgradeGo: (picked) => `Continuar hacia ${picked}`,
    packTitle: (pack) => `Pack ${pack}`,
    fromDate: (date) => `A partir del ${date}`,
    heroTitle: 'Su suscripción de Shyfter cambia.',
    packBaseBilled: (pack, price) =>
      `El pack ${pack} básico se factura a ${price} al mes, sin usuarios adicionales ni Boosters. El importe exacto figura en su factura.`,
    yourTotalPerMonth: (total) => `Su total: ${total} al mes`,
    beyondIncluded: (price) => `Por encima, ${price} por tramo de 10 usuarios`,
    tooExpensive: '¿Demasiado caro?',
    theDetail: 'El detalle',
    cumulativeLong:
      'Los packs son acumulativos: cada nivel incluye por completo el anterior. Las funcionalidades están fijadas por pack, no es posible añadir una funcionalidad de un pack superior. Solo los Boosters se añaden como opción, sea cual sea el pack.',
    cumulativeShort:
      'Las funcionalidades están fijadas por pack. Solo los Boosters se añaden como opción, sea cual sea el pack. Los planes superiores se detallan más abajo.',
    confirmHereAndDone: 'Confirme aquí y queda resuelto, no hay nada más que hacer.',
    newRateApplies: (date) => ` La nueva tarifa se aplicará en su primera factura emitida a partir del ${date}.`,
    recorded: 'Gracias, queda registrado',
    confirmSwitchTo: (pack) => `Perfecto, confirmo el paso a ${pack}`,
    compareFour:
      'Compare los cuatro planes, elija el que corresponde a su uso real, y ajustamos',
    advisedTitle: (pack) => `Según su uso, ${pack} podría bastarle`,
    advisedBody: (reasons) => `Hemos mirado lo que realmente usa desde hace tres meses${reasons}. Le toca`,
    choose: (pack) => `Elegir ${pack}`,
    yourPlan: 'Su plan',
    whateverThePack: 'Sea cual sea el pack,',
    usersIncluded: (count) => `${count} usuarios están incluidos`,
    beyondCount: (price) => `${price} por tramo de 10 usuarios`,
    boostersTitle: 'Boosters',
    boostersBlurb:
      'Opcionales en los cuatro packs, facturados por separado. Sus Boosters activos no cambian.',
    changePlan: 'Cambiar de plan',
    pickThenConfirm: 'Seleccione un plan arriba y confirme aquí. El cambio se aplica',
    appliesOn: (date) => ` en su primera factura emitida a partir del ${date}`,
    onYourNextInvoice: ' en su próxima factura',
    guaranteeNoDataLost: 'No se elimina ningún dato al cambiar de pack',
    guaranteeBoosters: 'Sus Boosters activos no cambian',
    guaranteeUsers: (price) => `${price} por tramo de 10 usuarios`,
    guaranteeRevert: 'Puede cambiar de pack sobre la marcha, cuando quiera',
    recap: 'Resumen',
    packWithUsers: (pack, users) => `Pack ${pack} (${users} usuarios incluidos)`,
    usersTiers: (users, tiers, included) =>
      `${users} usuarios, es decir ${tiers} tramo(s) de 10 por encima de los ${included} incluidos`,
    monthlyTotal: 'Total mensual',
    perMonth: '/ mes',
    effectiveFrom: 'Entrada en vigor',
    firstInvoiceFrom: (date) => `Su primera factura emitida a partir del ${date}`,
    nextInvoice: 'Su próxima factura',
    requestRecorded: 'Solicitud registrada',
    requestRecordedLong:
      'Solicitud registrada. Su Customer Success Manager valida el cambio en 24 horas laborables.',
    appliedOn: (date) => `, aplicado en su primera factura emitida a partir del ${date}`,
    requestSent: 'Solicitud enviada',
    confirmSwitch: (pack) => `Confirmar el paso a ${pack}`,
    alreadyActive: 'Su nuevo plan ya está activo. Para cambiarlo, escriba a',
    thanksSoon: 'Gracias por seguir confiando en nosotros 😍',
    csmValidates:
      'Estamos realmente contentos de que siga con nosotros. Su Customer Success Manager valida el cambio en 24 horas laborables, y acaba de recibir un correo de confirmación.',
    cantWait: 'Y estamos impacientes por mostrarle lo que preparamos para los próximos meses.',
    openShyfter: 'Abrir Shyfter',
    backToPlans: 'Volver a los planes',
    confirmFailed: 'No hemos podido registrar su elección. Inténtelo de nuevo o contacte con nosotros.',
    payingToday: (price) => `Su última factura fue de ${price} sin IVA`,
    optionsIncluded: ', opciones y usuarios incluidos',
    usersIncludedShort: (count) => `${count} usuarios incluidos`,
    whatsIncluded: 'Lo que incluye',
    saving: 'Guardando…',
    everythingIn: (pack) => `Todo lo que contiene ${pack}`,
    thePack: (pack) => `El pack ${pack}`,
    allSuitsYou: '¿Le encaja todo?',
    ifTooMuch: 'Si es demasiado',
    notUsingAll: 'Si no usa todo, no lo paga todo.',
    compareFourTail: 'su suscripción.',
    advisedTail: 'juzgar, usted conoce sus necesidades mejor que nuestras estadísticas.',
    popular: 'Popular',
    stayOn: (pack) => `Quedarme en ${pack}`,
    chooseWeAdjust: 'Elija, nosotros ajustamos.',
    noFeesTail: ', sin gastos de gestión y sin interrupción del servicio.',
    nextInvoiceInline: ' en su factura siguiente',
    byConfirming: (pack, applied) => `Al confirmar, solicita el paso a ${pack}${applied}.`,
    extraUsersSuffix: 'más.',
    vatFooter: (date) => `Precios sin IVA. Tarifa en vigor${date}.`,
    terms: 'Términos y condiciones',
  },
};

/**
 * Where a client writes about this offer.
 *
 * The campaign's own mailbox, the one the announcement and the confirmation are sent from, so a
 * reply about a price lands with the people running the switch rather than with support.
 */
export const CONTACT_EMAIL = 'pricing@shyfter.co';

const COPY: Record<Lang, Copy> = { fr: FR, en: EN, nl: NL, es: ES };

/** Falls back to English, the same fallback PricingOfferLanguageService uses server side. */
export const copyFor = (language: string | undefined | null): Copy =>
  COPY[(language ?? '') as Lang] ?? COPY.en;

/**
 * Terms and conditions, per market.
 *
 * Keyed on language first because that is what the reader needs, then narrowed by country where
 * a market has its own page. Anything unmapped lands on the English page rather than nowhere.
 */
export const termsUrl = (language: string | undefined | null, country: string | undefined | null): string => {
  const lang = (language ?? '').toLowerCase();
  const iso = (country ?? '').toUpperCase();

  if (lang === 'nl') {
    return 'https://shyfter.com/nl-be/avv';
  }
  if (lang === 'es') {
    return 'https://shyfter.com/es-es/terminos-y-condiciones';
  }
  if (lang === 'fr') {
    return iso === 'BE'
      ? 'https://shyfter.com/fr-be/conditions-generales-de-vente'
      : 'https://shyfter.com/fr-fr/conditions-generales-de-vente';
  }

  return 'https://shyfter.com/en/terms-conditions';
};

/** The effective date, written the way the language writes it. */
export const formatDate = (iso: string | null, copy: Copy): string => {
  if (!iso) {
    return '';
  }
  const parts = iso.split('-');
  if (parts.length !== 3) {
    return iso;
  }
  const month = copy.months[Number(parts[1]) - 1] ?? '';

  return copy.date(Number(parts[2]), month, parts[0]);
};
