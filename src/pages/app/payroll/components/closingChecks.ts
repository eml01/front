import { TFunction } from 'i18next';
import { ClosingCheckCode } from '../api/closing';

/**
 * Le vocabulaire des controles de cloture, partage par l'ecran et sa popup de
 * detail : un libelle qui divergerait entre les deux ferait douter du chiffre.
 * Les textes vivent dans v4.json, ici ne restent que les cles.
 */
const CHECKS = 'payroll.closing-checks';

/**
 * Tous les controles n'ont pas de singulier ni d'explication : demander une cle
 * absente rendrait la cle elle-meme a l'ecran.
 */
const CHECK_META: Record<ClosingCheckCode, { one: boolean; help: boolean }> = {
  timesheet_not_validated: { one: true, help: false },
  missing_contract: { one: true, help: false },
  missing_ssa_number: { one: true, help: false },
  unmapped_code: { one: true, help: true },
  no_partner: { one: false, help: false },
  week_not_locked: { one: true, help: false },
  dimona_missing: { one: true, help: false },
  dimona_without_work: { one: true, help: false },
  clocking_not_closed: { one: true, help: false },
  clocking_spanning_two_days: { one: true, help: false },
  clocking_overlap: { one: true, help: false },
  clocking_anomaly: { one: true, help: false },
  shift_without_clocking: { one: true, help: true },
  contract_number_mismatch: { one: true, help: false },
  group_department_not_ready: { one: true, help: false },
};

/**
 * Le titre d'un controle, accorde. Un compteur a 1 suivi d'un pluriel se lit comme
 * une machine, et fait douter du chiffre lui-meme.
 */
export const checkTitle = (t: TFunction, code: ClosingCheckCode, count: number): string =>
  count === 1 && CHECK_META[code]?.one ? t(`${CHECKS}.${code}.one`) : t(`${CHECKS}.${code}.title`);

/**
 * Le meme titre en tete de ligne : la liste enumere des points, chacun commence
 * par une majuscule. Dans la popup il suit un compteur ("4 Dimona sans
 * prestation"), donc il y reste tel quel - les titres qui portent deja leur
 * capitale, comme Dimona, la gardent dans les deux cas.
 */
export const checkTitleSentence = (t: TFunction, code: ClosingCheckCode, count: number): string => {
  const title = checkTitle(t, code, count);

  return title.charAt(0).toUpperCase() + title.slice(1);
};

export const checkDetail = (t: TFunction, code: ClosingCheckCode): string => t(`${CHECKS}.${code}.detail`);

/** Ce que le controle veut dire, pour celui qui le lit sans connaitre le vocabulaire interne. */
export const checkHelp = (t: TFunction, code: ClosingCheckCode): string | undefined =>
  CHECK_META[code]?.help ? t(`${CHECKS}.${code}.help`) : undefined;

/** Libelles des codes du moteur de conformite, pour ne pas afficher des constantes brutes. */
export const anomalyLabel = (t: TFunction, code: string): string =>
  t(`payroll.anomalies.${code}`, { defaultValue: code.toLowerCase() });

/**
 * L'ecran ou se regle une famille entiere, quand il en existe un : la popup de
 * detail l'offre en second recours, apres les liens par personne.
 */
export const CHECK_ROUTES: Partial<Record<ClosingCheckCode, { to: string; labelKey: string }>> = {
  timesheet_not_validated: { to: '/app/payroll/period-summary/all', labelKey: 'payroll.check-routes.all-sheets' },
  // Le numero de contrat du secretariat social se saisit sur la fiche RH du collaborateur.
  missing_contract: { to: '/app/team/collaborators', labelKey: 'payroll.check-routes.open-team' },
  unmapped_code: { to: '/app/settings/hr/dayoffs', labelKey: 'payroll.check-routes.map-codes' },
  week_not_locked: { to: '/app/payroll/locking', labelKey: 'payroll.check-routes.open-locking' },
  dimona_missing: { to: '/app/documents/dimona/statement', labelKey: 'payroll.check-routes.all-dimona' },
  dimona_without_work: { to: '/app/documents/dimona/statement', labelKey: 'payroll.check-routes.all-dimona' },
  contract_number_mismatch: { to: '/app/team/collaborators', labelKey: 'payroll.check-routes.open-team' },
};

/** Les ecrans de paie qui savent lire un mois dans l'URL. */
const MONTH_AWARE_ROUTES = ['/app/payroll/period-summary/all', '/app/payroll/locking'];

/**
 * La destination, avec le mois de la cloture quand l'ecran sait le lire : sinon on
 * arrive sur le mois courant, et la liste ne montre pas la periode qu'on cloture.
 */
export const routeForMonth = (to: string, month: string): string =>
  MONTH_AWARE_ROUTES.includes(to) ? `${to}?month=${month}` : to;
