import { UNMAPPED_SCREEN_PREFIX, screenName } from './screenName';

/**
 * Real paths taken from the app routers, one per screen, with the ids, dates and hashes the
 * router actually produces. Any route added to the app belongs here.
 */
const REAL_PATHS: [string, string][] = [
  // Public
  ['/', 'Racine'],
  ['/login', 'Connexion'],
  ['/forgot-password', 'Mot de passe oublié'],
  ['/change-password', 'Changer mot de passe'],
  ['/subscribe/1234', 'Abonnement (public)'],
  ['/offers/9f8b2c1d4e5a6b7c', 'Offre (public)'],
  ['/quotes/9f8b2c1d4e5a6b7c', 'Devis (public)'],
  ['/self-service/9f8b2c1d4e5a6b7c', 'Self-service (public)'],
  ['/schedule/9f8b2c1d4e5a6b7c', 'Horaire partagé (public)'],

  // App root and dashboard
  ['/app', 'App - Accueil'],
  ['/app/dashboard', 'Dashboard'],

  // Clockings
  ['/app/clockings/2026-08-11', 'Pointage'],
  ['/app/clockings/clocking-validation', 'Pointage - Validation'],

  // Schedule
  ['/app/hours/manage', 'Planning'],
  ['/app/hours/manage/day/2026-08-11', 'Planning - Jour'],
  ['/app/hours/manage/week/2026-08-06', 'Planning - Semaine'],
  ['/app/hours/manage/month/2026-08-01', 'Planning - Mois'],
  ['/app/hours/manage/services/2026-08-06', 'Planning - Services'],
  ['/app/hours/manage/operational/2026-08-11', 'Planning - Opérationnel'],

  // Hours
  ['/app/hours', 'Heures'],
  ['/app/hours/messages', 'Messages'],
  ['/app/hours/shift-approvals', 'Approbations de shifts'],
  ['/app/hours/shift-modification-requests', 'Demandes de modification de shift'],
  ['/app/hours/shift-notifications', 'Notifications de shift'],
  ['/app/hours/shyfts-market', 'Marché de shifts'],
  ['/app/hours/swap-shift', 'Échange de shift'],
  ['/app/hours/tasks-forecasts', 'Prévisions de tâches'],
  ['/app/hours/vacation-requests', 'Demandes de congés'],

  // Team
  ['/app/team', 'Équipe'],
  ['/app/team/collaborators', 'Collaborateurs'],
  ['/app/team/collaborators/all', 'Collaborateurs - Liste complète'],
  ['/app/team/collaborators/12345/dashboard', 'Collaborateur - Dashboard'],
  ['/app/team/collaborators/12345/profile', 'Collaborateur - Profil'],
  ['/app/team/collaborators/12345/activity', 'Collaborateur - Activité'],
  ['/app/team/collaborators/12345/counters', 'Collaborateur - Compteurs'],
  ['/app/team/collaborators/12345/reports', 'Collaborateur - Rapports'],
  ['/app/team/collaborators/12345/documents', 'Collaborateur - Documents'],
  ['/app/team/collaborators/12345/drive', 'Collaborateur - Drive'],
  ['/app/team/collaborators/12345/dimona', 'Collaborateur - Dimona'],
  ['/app/team/collaborators/12345/notes', 'Collaborateur - Notes'],
  ['/app/team/collaborators/12345/schedule', 'Collaborateur - Horaire'],
  ['/app/team/payslips', 'Fiches de paie'],
  ['/app/team/payslips/import/987', 'Fiches de paie'],
  ['/app/team/pending-collaborators', 'Collaborateurs en attente'],
  ['/app/team/pending-registrations', 'Inscriptions en attente'],
  ['/app/team/rup-history', 'Historique RUP'],

  // Reports
  ['/app/reports', 'Rapports'],
  ['/app/reports/timesheets', 'Rapports - Prestations'],
  ['/app/reports/activity-reports', 'Rapports - Activité'],
  ['/app/reports/ai-reports', 'Rapports - IA'],
  ['/app/reports/annualization', 'Rapports - Annualisation'],
  ['/app/reports/category-report', 'Rapports - Catégories'],
  ['/app/reports/checklist-audits', 'Rapports - Audits checklist'],
  ['/app/reports/hr-sheets', 'Rapports - Fiches RH'],
  ['/app/reports/hr-sheet-exports', 'Rapports - Export fiches RH'],
  ['/app/reports/leave-reports', 'Rapports - Congés'],
  ['/app/reports/pay-france', 'Rapports - Paie France'],
  ['/app/reports/pay-periods', 'Rapports - Périodes de paie'],
  ['/app/reports/pay-periods/42/absences', 'Rapports - Périodes de paie'],
  ['/app/reports/service-sheets', 'Rapports - Fiches de service'],

  // Settings
  ['/app/settings', 'Réglages'],
  ['/app/settings/information/profile', 'Réglages - Informations'],
  ['/app/settings/general', 'Réglages - Général'],
  ['/app/settings/team', 'Réglages - Équipe'],
  ['/app/settings/sections', 'Réglages - Sections'],
  ['/app/settings/skills', 'Réglages - Compétences'],
  ['/app/settings/tasks', 'Réglages - Tâches'],
  ['/app/settings/attributes', 'Réglages - Attributs'],
  ['/app/settings/schedule', 'Réglages - Planning'],
  ['/app/settings/freeshifts', 'Réglages - Freeshifts'],
  ['/app/settings/clocking', 'Réglages - Pointage'],
  ['/app/settings/hr', 'Réglages - RH'],
  ['/app/settings/dimona', 'Réglages - Dimona'],
  ['/app/settings/documents/templates/77/zones', 'Réglages - Documents'],
  ['/app/settings/insights', 'Réglages - Insights'],
  ['/app/settings/integrations', 'Réglages - Intégrations'],
  ['/app/settings/billing', 'Réglages - Facturation'],

  // Documents
  ['/app/documents', 'Documents'],
  ['/app/documents/documents', 'Documents - Fichiers'],
  ['/app/documents/contracts/551/zones', 'Documents - Contrats'],
  ['/app/documents/dimona', 'Documents - Dimona'],
  ['/app/documents/dpae', 'Documents - DPAE'],
  ['/app/documents/weekly-reports/33', 'Documents - Rapports hebdo'],

  // Misc
  ['/app/conversations/8123', 'Conversations'],
  ['/app/smart-analytics', 'Smart Analytics'],
  ['/app/logs', 'Logs'],

  // Super Admin
  ['/app/super-admin', 'Super Admin'],
  ['/app/super-admin/accounts', 'Super Admin - Comptes'],
  ['/app/super-admin/account-management', 'Super Admin - Gestion de compte'],
  ['/app/super-admin/change-email', 'Super Admin - Changer email'],
  ['/app/super-admin/users-import', 'Super Admin - Import utilisateurs'],
  ['/app/super-admin/users-batch', 'Super Admin - Users batch'],
  ['/app/super-admin/impersonate', 'Super Admin - Impersonate'],
  ['/app/super-admin/data-metrics', 'Super Admin - Data metrics'],
  ['/app/super-admin/deleted-profiles', 'Super Admin - Profils supprimés'],
  ['/app/super-admin/nps', 'Super Admin - NPS'],
  ['/app/super-admin/gossip', 'Super Admin - Gossip'],
  ['/app/super-admin/iac/12', 'Super Admin - IAC'],
  ['/app/super-admin/ai-overview', 'Super Admin - Vue IA'],
  ['/app/super-admin/ai-usage', 'Super Admin - Usage IA'],
  ['/app/super-admin/ai-failures', 'Super Admin - Échecs IA'],
  ['/app/super-admin/ai-knowledge', 'Super Admin - Base de connaissances IA'],
  ['/app/super-admin/ai-cost-breakdown', 'Super Admin - Coûts IA'],
  ['/app/super-admin/accounting/quotes/new', 'Super Admin - Devis'],
  ['/app/super-admin/accounting/offers', 'Super Admin - Offres'],
  ['/app/super-admin/accounting/customers/908', 'Super Admin - Clients'],
  ['/app/super-admin/accounting/invoices/new', 'Super Admin - Factures'],
  ['/app/super-admin/accounting/credit-notes/12', 'Super Admin - Notes de crédit'],
  ['/app/super-admin/accounting/subscriptions/12', 'Super Admin - Abonnements'],
  ['/app/super-admin/accounting/partner-invoices/12', 'Super Admin - Factures partenaires'],
  ['/app/super-admin/accounting/pricing-migration', 'Super Admin - Migration pricing'],
  ['/app/super-admin/accounting/pricing-simulator', 'Super Admin - Simulateur pricing'],
  ['/app/super-admin/accounting/account-options', 'Super Admin - Options de compte'],
];

describe('screenName', () => {
  it.each(REAL_PATHS)('maps %s', (pathname, expected) => {
    expect(screenName(pathname)).toBe(expected);
  });

  it('leaves no real app route unmapped', () => {
    const unmapped = REAL_PATHS.map(([pathname]) => pathname).filter((pathname) =>
      screenName(pathname).startsWith(UNMAPPED_SCREEN_PREFIX),
    );

    expect(unmapped).toEqual([]);
  });

  it('never leaks an id, a date or a uuid into a screen name', () => {
    const leaking = REAL_PATHS.map(([pathname]) => screenName(pathname)).filter(
      (name) =>
        /\d{4}-\d{2}-\d{2}/.test(name) ||
        /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(name) ||
        /\d/.test(name),
    );

    expect(leaking).toEqual([]);
  });

  it('ignores a trailing slash', () => {
    expect(screenName('/app/hours/manage/week/2026-08-06/')).toBe('Planning - Semaine');
  });

  it('normalises an unmapped path instead of returning it raw', () => {
    expect(screenName('/app/whatever/12345/2026-08-11')).toBe(`${UNMAPPED_SCREEN_PREFIX}/app/whatever/:id/:date`);
    expect(screenName('/app/whatever/3fa85f64-5717-4562-b3fc-2c963f66afa6')).toBe(
      `${UNMAPPED_SCREEN_PREFIX}/app/whatever/:uuid`,
    );
  });
});
