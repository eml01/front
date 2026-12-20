/**
 * Maps a pathname onto a stable, readable screen name.
 *
 * The table mirrors the GTM variable "JS - App Page Name" (container GTM-MWHZB62) so PostHog
 * and GA4 group screens the same way, with two deliberate differences: no `[APP] ` prefix
 * (it only served to filter in GA4) and accents are kept (GTM transpiled them away).
 *
 * Rules are evaluated from the most specific to the most generic, first match wins, so a new
 * rule must be inserted above the section prefix it refines. Anything unmatched falls into the
 * `Autre: ` bucket with its ids, dates and uuids stripped: readable enough to spot a route that
 * still needs a name, never a source of thousands of distinct screens.
 */

export const UNMAPPED_SCREEN_PREFIX = 'Autre: ';

const RULES: [RegExp, string][] = [
  // Authentication and public pages
  [/^\/login/, 'Connexion'],
  [/^\/forgot-password/, 'Mot de passe oublié'],
  [/^\/change-password/, 'Changer mot de passe'],
  [/^\/subscribe\//, 'Abonnement (public)'],
  [/^\/offers\//, 'Offre (public)'],
  [/^\/quotes\//, 'Devis (public)'],
  [/^\/self-service\//, 'Self-service (public)'],
  [/^\/schedule\//, 'Horaire partagé (public)'],

  // Dashboard
  [/^\/app\/dashboard/, 'Dashboard'],

  // Clockings
  [/^\/app\/clockings\/clocking-validation/, 'Pointage - Validation'],
  [/^\/app\/clockings/, 'Pointage'],

  // Schedule (hours/manage)
  [/^\/app\/hours\/manage\/day/, 'Planning - Jour'],
  [/^\/app\/hours\/manage\/operational/, 'Planning - Opérationnel'],
  [/^\/app\/hours\/manage\/week/, 'Planning - Semaine'],
  [/^\/app\/hours\/manage\/services/, 'Planning - Services'],
  [/^\/app\/hours\/manage\/month/, 'Planning - Mois'],
  [/^\/app\/hours\/manage/, 'Planning'],

  // Hours (other)
  [/^\/app\/hours\/messages/, 'Messages'],
  [/^\/app\/hours\/shift-approvals/, 'Approbations de shifts'],
  [/^\/app\/hours\/shift-modification-requests/, 'Demandes de modification de shift'],
  [/^\/app\/hours\/shift-notifications/, 'Notifications de shift'],
  [/^\/app\/hours\/shyfts-market/, 'Marché de shifts'],
  [/^\/app\/hours\/swap-shift/, 'Échange de shift'],
  [/^\/app\/hours\/tasks-forecasts/, 'Prévisions de tâches'],
  [/^\/app\/hours\/vacation-requests/, 'Demandes de congés'],
  [/^\/app\/hours/, 'Heures'],

  // Collaborator record (the id segment is matched, never kept)
  [/^\/app\/team\/collaborators\/[^/]+\/dashboard/, 'Collaborateur - Dashboard'],
  [/^\/app\/team\/collaborators\/[^/]+\/profile/, 'Collaborateur - Profil'],
  [/^\/app\/team\/collaborators\/[^/]+\/activity/, 'Collaborateur - Activité'],
  [/^\/app\/team\/collaborators\/[^/]+\/counters/, 'Collaborateur - Compteurs'],
  [/^\/app\/team\/collaborators\/[^/]+\/reports/, 'Collaborateur - Rapports'],
  [/^\/app\/team\/collaborators\/[^/]+\/documents/, 'Collaborateur - Documents'],
  [/^\/app\/team\/collaborators\/[^/]+\/drive/, 'Collaborateur - Drive'],
  [/^\/app\/team\/collaborators\/[^/]+\/dimona/, 'Collaborateur - Dimona'],
  [/^\/app\/team\/collaborators\/[^/]+\/notes/, 'Collaborateur - Notes'],
  [/^\/app\/team\/collaborators\/[^/]+\/schedule/, 'Collaborateur - Horaire'],
  [/^\/app\/team\/collaborators\/all/, 'Collaborateurs - Liste complète'],
  [/^\/app\/team\/collaborators/, 'Collaborateurs'],
  [/^\/app\/team\/payslips/, 'Fiches de paie'],
  [/^\/app\/team\/pending-collaborators/, 'Collaborateurs en attente'],
  [/^\/app\/team\/pending-registrations/, 'Inscriptions en attente'],
  [/^\/app\/team\/rup-history/, 'Historique RUP'],
  [/^\/app\/team/, 'Équipe'],

  // Reports
  [/^\/app\/reports\/timesheets/, 'Rapports - Prestations'],
  [/^\/app\/reports\/activity-reports/, 'Rapports - Activité'],
  [/^\/app\/reports\/ai-reports/, 'Rapports - IA'],
  [/^\/app\/reports\/annualization/, 'Rapports - Annualisation'],
  [/^\/app\/reports\/category-report/, 'Rapports - Catégories'],
  [/^\/app\/reports\/checklist-audits/, 'Rapports - Audits checklist'],
  [/^\/app\/reports\/hr-sheet-exports/, 'Rapports - Export fiches RH'],
  [/^\/app\/reports\/hr-sheets/, 'Rapports - Fiches RH'],
  [/^\/app\/reports\/leave-reports/, 'Rapports - Congés'],
  [/^\/app\/reports\/pay-france/, 'Rapports - Paie France'],
  [/^\/app\/reports\/pay-periods/, 'Rapports - Périodes de paie'],
  [/^\/app\/reports\/service-sheets/, 'Rapports - Fiches de service'],
  [/^\/app\/reports/, 'Rapports'],

  // Settings
  [/^\/app\/settings\/information/, 'Réglages - Informations'],
  [/^\/app\/settings\/general/, 'Réglages - Général'],
  [/^\/app\/settings\/team/, 'Réglages - Équipe'],
  [/^\/app\/settings\/sections/, 'Réglages - Sections'],
  [/^\/app\/settings\/skills/, 'Réglages - Compétences'],
  [/^\/app\/settings\/tasks/, 'Réglages - Tâches'],
  [/^\/app\/settings\/attributes/, 'Réglages - Attributs'],
  [/^\/app\/settings\/schedule/, 'Réglages - Planning'],
  [/^\/app\/settings\/freeshifts/, 'Réglages - Freeshifts'],
  [/^\/app\/settings\/clocking/, 'Réglages - Pointage'],
  [/^\/app\/settings\/hr/, 'Réglages - RH'],
  [/^\/app\/settings\/dimona/, 'Réglages - Dimona'],
  [/^\/app\/settings\/documents/, 'Réglages - Documents'],
  [/^\/app\/settings\/insights/, 'Réglages - Insights'],
  [/^\/app\/settings\/integrations/, 'Réglages - Intégrations'],
  [/^\/app\/settings\/billing/, 'Réglages - Facturation'],
  [/^\/app\/settings/, 'Réglages'],

  // Documents
  [/^\/app\/documents\/contracts/, 'Documents - Contrats'],
  [/^\/app\/documents\/dimona/, 'Documents - Dimona'],
  [/^\/app\/documents\/dpae/, 'Documents - DPAE'],
  [/^\/app\/documents\/weekly-reports/, 'Documents - Rapports hebdo'],
  [/^\/app\/documents\/documents/, 'Documents - Fichiers'],
  [/^\/app\/documents/, 'Documents'],

  // Misc
  [/^\/app\/conversations/, 'Conversations'],
  [/^\/app\/smart-analytics/, 'Smart Analytics'],
  [/^\/app\/logs/, 'Logs'],

  // Super Admin
  [/^\/app\/super-admin\/accounting\/account-options/, 'Super Admin - Options de compte'],
  [/^\/app\/super-admin\/accounting\/credit-notes/, 'Super Admin - Notes de crédit'],
  [/^\/app\/super-admin\/accounting\/customers/, 'Super Admin - Clients'],
  [/^\/app\/super-admin\/accounting\/invoices/, 'Super Admin - Factures'],
  [/^\/app\/super-admin\/accounting\/offers/, 'Super Admin - Offres'],
  [/^\/app\/super-admin\/accounting\/partner-invoices/, 'Super Admin - Factures partenaires'],
  [/^\/app\/super-admin\/accounting\/pricing-migration/, 'Super Admin - Migration pricing'],
  [/^\/app\/super-admin\/accounting\/pricing-batch/, 'Super Admin - Pricing Batch'],
  [/^\/app\/super-admin\/hubspot-sync/, 'Super Admin - Synchro HubSpot'],
  [/^\/app\/super-admin\/accounting\/pricing-simulator/, 'Super Admin - Simulateur pricing'],
  [/^\/app\/super-admin\/accounting\/quotes/, 'Super Admin - Devis'],
  [/^\/app\/super-admin\/accounting\/subscriptions/, 'Super Admin - Abonnements'],
  [/^\/app\/super-admin\/account-management/, 'Super Admin - Gestion de compte'],
  [/^\/app\/super-admin\/accounts/, 'Super Admin - Comptes'],
  [/^\/app\/super-admin\/ai-cost-breakdown/, 'Super Admin - Coûts IA'],
  [/^\/app\/super-admin\/ai-failures/, 'Super Admin - Échecs IA'],
  [/^\/app\/super-admin\/ai-knowledge/, 'Super Admin - Base de connaissances IA'],
  [/^\/app\/super-admin\/ai-overview/, 'Super Admin - Vue IA'],
  [/^\/app\/super-admin\/ai-usage/, 'Super Admin - Usage IA'],
  [/^\/app\/super-admin\/change-email/, 'Super Admin - Changer email'],
  [/^\/app\/super-admin\/data-metrics/, 'Super Admin - Data metrics'],
  [/^\/app\/super-admin\/deleted-profiles/, 'Super Admin - Profils supprimés'],
  [/^\/app\/super-admin\/gossip/, 'Super Admin - Gossip'],
  [/^\/app\/super-admin\/iac/, 'Super Admin - IAC'],
  [/^\/app\/super-admin\/impersonate/, 'Super Admin - Impersonate'],
  [/^\/app\/super-admin\/nps/, 'Super Admin - NPS'],
  [/^\/app\/super-admin\/users-batch/, 'Super Admin - Users batch'],
  [/^\/app\/super-admin\/users-import/, 'Super Admin - Import utilisateurs'],
  [/^\/app\/super-admin/, 'Super Admin'],

  // App root
  [/^\/app\/?$/, 'App - Accueil'],
  [/^\/$/, 'Racine'],
];

/**
 * Strips everything that would explode the cardinality of an unmapped screen: uuids, dates,
 * numeric ids and long opaque tokens such as the hashes used by the public pages.
 */
function normalizeUnmappedPath(path: string): string {
  return path
    .replace(/\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, '/:uuid')
    .replace(/\/\d{4}-\d{2}-\d{2}/g, '/:date')
    .replace(/\/\d+/g, '/:id')
    .replace(/\/[A-Za-z0-9_-]{16,}/g, '/:token');
}

export function screenName(pathname: string): string {
  const path = pathname.replace(/\/+$/, '') || '/';

  for (let i = 0; i < RULES.length; i++) {
    if (RULES[i][0].test(path)) {
      return RULES[i][1];
    }
  }

  return UNMAPPED_SCREEN_PREFIX + normalizeUnmappedPath(path);
}
