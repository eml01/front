import apiV4 from '@/api';
import apiV3 from '@/api/v3';

/**
 * Export de la paie.
 *
 * Le moteur d'export existe deja et il est sensible : il ecrit des fichiers,
 * appelle les API des secretariats sociaux et enchaine des jobs. Cette couche
 * ne fait que declencher l'appel existant et lire l'historique qu'il ecrit.
 */

export interface ExportFile {
  name: string;
  url: string;
}

export interface ExportAuthor {
  recordId: string;
  displayName: string;
}

export interface ExportRun {
  id: string;
  /** Le lot que cet export a porte, null pour un export de tout le mois. */
  batch: { id: number; name: string } | null;
  /** Les etablissements que cet export a portes. */
  departments?: { departmentId: number; name: string }[];
  /**
   * L'etablissement d'ou la course est partie.
   *
   * Un export de groupe se lit dans l'historique de chaque etablissement qu'il
   * porte : celui qui le lit n'est pas toujours celui qui l'a lance.
   */
  launchedFrom?: { departmentId: number; name: string } | null;
  /** Combien de fiches validees la course a portees. */
  sheets?: number | null;
  /**
   * Quand tous les jobs de fichiers ont fini, Excel compris. Null tant que ca
   * tourne : le premier fichier n'annonce que le job le plus rapide.
   */
  finishedAt?: string | null;
  createdAt: string;
  sendingDate: string | null;
  start: string;
  end: string;
  period: string;
  createdBy: ExportAuthor;
  files: ExportFile[];
  /**
   * Present quand le secretariat social attend un envoi explicite (Securex,
   * Liantis) : la generation prepare les fichiers, `url` les transmet.
   */
  export: { exported: boolean; partner: string; url: string } | null;
  latestExport: { sentAt: string; successful: boolean | null; exportedAt: string | null } | null;
  /** Exports hebdomadaires rattaches au mois. */
  children: ExportRun[];
}

export interface ExportHistory {
  exports: ExportRun[];
  /** Le partenaire est injoignable : l'envoi echouera. */
  down: boolean;
}

export const getExportHistory = async () => {
  const { response } = await apiV4<ExportHistory>('hr-sheets/exports');

  return response;
};

/**
 * Transmet un export au secretariat social qui attend un envoi explicite.
 *
 * `url` est l'adresse V3 complete ecrite par le back ; apiV3 ne prend que le
 * chemin sous sa propre base, l'hote change d'un environnement a l'autre.
 * `force` renvoie un mois deja transmis, apres confirmation.
 */
export const sendExportToPartner = async (url: string, force = false) => {
  await apiV3(new URL(url).pathname.replace(/^\/api\//, ''), {
    method: 'POST',
    body: JSON.stringify(force ? { force: true } : {}),
  });
};

/** Les motifs d'un refus d'envoi, par champ : `export` dit que le mois est deja transmis. */
export const partnerRefusals = (error: unknown): Record<string, string[]> =>
  (error as { response?: { errors?: Record<string, string[]> } })?.response?.errors ?? {};

export interface GenerateExportResult {
  message: string;
  timesheetId: string;
  /** Une course par dossier employeur : plusieurs quand la selection en couvre plusieurs. */
  timesheetIds?: string[];
}

/** Deja lance pour cette periode : le back refuse en 409, ce n'est pas une panne. */
export const EXPORT_ALREADY_RUNNING = 'export_already_running';

/**
 * `batchId` : n'exporter qu'un lot cloture, au lieu de tout ce qui est valide.
 * `departmentIds` : couvrir plusieurs etablissements du meme dossier employeur dans
 * un seul fichier. Absent, l'export ne porte que l'etablissement courant.
 */
export const generateExport = async (start: string, batchId?: number | null, departmentIds?: number[]) => {
  const { response } = await apiV4<GenerateExportResult>('hr-sheets/generate', {
    method: 'POST',
    body: JSON.stringify({
      start,
      ...(batchId ? { batchId } : {}),
      ...(departmentIds && departmentIds.length > 1 ? { departmentIds } : {}),
    }),
  });

  return response;
};

/** Le code de refus porte par le back, quand il en donne un. */
const refusalCode = (error: unknown): string | null =>
  (error as { response?: { error?: string } })?.response?.error ?? null;

/** Rien de valide, rien a exporter : le back refuse en 422. */
export const EXPORT_NOTHING_VALIDATED = 'no_validated_timesheets';

/**
 * Le 422 nu compte encore pour "rien a exporter" (des refus anciens n'ont pas de
 * code), mais un 422 code autrement est un autre refus : le confondre affichait
 * "aucune fiche validee" a la place du vrai motif.
 */
export const isNothingValidated = (error: unknown): boolean =>
  refusalCode(error) === EXPORT_NOTHING_VALIDATED ||
  ((error as { status?: number })?.status === 422 && refusalCode(error) === null);

/** Le mois n'est pas cloture et le compte exige la cloture avant tout export. */
export const EXPORT_CLOSING_REQUIRED = 'closing_required';

export const isClosingRequired = (error: unknown): boolean => refusalCode(error) === EXPORT_CLOSING_REQUIRED;

/** Les etablissements qui retiennent l'export, nommes par le back. */
export const closingRequiredEstablishments = (error: unknown): string[] =>
  (error as { response?: { establishments?: string[] } })?.response?.establishments ?? [];

/** Combien de fiches sont validees pour ce mois : ce qui partira, ou pas. */
export const getMonthValidationCount = async (month: string) => {
  const { response } = await apiV4<{ validated: boolean }[]>(`timesheets?month=${month}`);
  const sheets = response ?? [];

  return { total: sheets.length, validated: sheets.filter((sheet) => sheet.validated).length };
};

export const isAlreadyRunning = (error: unknown): boolean =>
  (error as { status?: number })?.status === 409 ||
  (error as { response?: { error?: string } })?.response?.error === EXPORT_ALREADY_RUNNING;

export interface ExportPersonCode {
  code: string;
  label: string;
  hours: number;
}

export interface ExportPerson {
  recordId: string;
  name: string;
  nationalNumber: string | null;
  contracts: string[];
  /** Sans numero de contrat, le fichier partenaire laisse tomber la personne. */
  droppedByPartner: boolean;
  hours: number;
  codes: ExportPersonCode[];
}

export interface ExportContent {
  timesheetId: string;
  periodStart?: string;
  /** null : l'export est anterieur a l'instantane, son contenu n'est pas connu. */
  people: ExportPerson[] | null;
  totals?: {
    people: number;
    hours: number;
    droppedByPartner: number;
    byCode: Record<string, number>;
  };
  codeLabels?: Record<string, string>;
}

export const getExportContent = async (timesheetId: string) => {
  const { response } = await apiV4<ExportContent>(`hr-sheets/exports/${timesheetId}/content`);

  return response;
};
