import { IDepartment } from '@/types/department.model';

/**
 * Les etablissements pour qui l'onglet Paie existe.
 *
 * Le parcours est ecrit autour de la paie belge : la dimona, le secretariat
 * social, le numero SSA, les codes du partenaire. Ailleurs il ne dirait rien de
 * juste, et la France a deja son propre module dans Rapports.
 *
 * C'est un choix produit, pas une garde de securite : les endpoints refusent
 * deja quiconque n'est pas gestionnaire de l'etablissement, et un manager qui
 * atteindrait l'URL ne verrait que les donnees de sa propre venue.
 *
 * La comparaison est ecrite ici plutot que par isCountry() de @/utils : ce module
 * est lu par le bandeau des le premier rendu et n'a aucune dependance, alors que le
 * barrel utils entraine i18n derriere lui et fait suspendre les tests de rendu.
 */
export const hasPayrollTab = (department?: IDepartment): boolean => department?.countryCode === 'BE';

/** Shared by the navigation and route: Payroll keeps the former Reports access requirement. */
export const canAccessPayroll = (department?: IDepartment): boolean =>
  department?.accountType !== 'RGPD' &&
  !!department?.access?.reports &&
  !!department?.access?.timesheets &&
  hasPayrollTab(department);

/**
 * Jusqu'ou va cette personne dans la paie de cet etablissement.
 *
 * Le niveau voyage avec l'etablissement (payload /departments) parce que le
 * bandeau doit trancher des le premier rendu, avant tout appel a la V4. Absent,
 * c'est 'approver' : le defaut du back pour tout manager, donc un compte qui n'a
 * rien configure garde l'onglet Paie tel qu'il etait.
 *
 * Cacher un bouton n'est pas une autorisation : la vraie garde est sur les
 * endpoints (PayrollPreparerRequest / PayrollApproverRequest cote V4). Ici on
 * evite seulement de proposer un ecran qui repondrait 403.
 */
export const transmitsPayroll = (department?: IDepartment): boolean =>
  (department?.params?.payrollLevel ?? 'approver') === 'approver';

/**
 * Les ecrans de la section Paie reserves a qui repond de ce qui part.
 *
 * Verrouiller et exporter sont ses actes ; le rapport complet est le document
 * qu'on lit juste avant de transmettre, et le seul ecran qui met les heures et les
 * soldes de tout le monde sur une page.
 */
export const APPROVER_SCREENS = ['/app/payroll/locking', '/app/payroll/export', '/app/payroll/full-report'];

/** Une destination dont la route n'existe pas pour un preparateur. */
export const isApproverScreen = (to: string): boolean => APPROVER_SCREENS.some((screen) => to.startsWith(screen));
