import { faArrowRight, faCheck, faLock, faTrash, faXmark } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { message, Modal, Tooltip } from 'antd';
import { useAppState } from '@/hooks/use-app-state';
import { IDayoff } from '@/types/dayoff.model';
import moment from 'moment';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';
import {
  ClosingCheck,
  ClosingCheckCode,
  ClosingSubject,
  cancelDimona,
  closeClockingAt,
  deleteClocking,
  saveContractNumber,
  saveNationalNumber,
} from '../api/closing';
import { getLockState, saveLock } from '../api/locks';
import { isApproverScreen } from '../levels';
import { periodSummaryDetailUrl } from '../period-summary';
import { payrollTokens } from '../styles/tokens';
import { CHECK_ROUTES, checkDetail, checkHelp, checkTitle, routeForMonth } from './closingChecks';
import { Btn, LinkBtn, Pill, Spinner } from './ui';

/**
 * Le detail d'un controle de cloture, personne par personne.
 *
 * L'ecran ne peut pas se contenter d'un compteur et d'un bouton vers une liste
 * complete : "22 contrats manquants" suivi de la liste des 300 collaborateurs ne
 * dit pas lesquels. Chaque anomalie est donc nommee ici, avec ses journees, et
 * chaque ligne mene a l'endroit exact ou elle se corrige - ou se derogee pour
 * cette personne seulement.
 */

const Shell = styled.div`
  ${payrollTokens};
  display: flex;
  flex-direction: column;
  max-height: 78vh;
`;

const Header = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 16px;
  padding: 22px 26px 14px;

  .titles {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 5px;
  }

  .title {
    font-size: 17px;
    font-weight: 600;
    display: flex;
    align-items: center;
    gap: 9px;
  }

  .subtitle {
    font-size: 12px;
    font-weight: 300;
    color: var(--fg-2);
  }

  /* L'explication du controle : plus longue que le sous-titre, donc posee sur un fond
     discret pour rester lisible sans concurrencer le titre. */
  .help {
    margin-top: 4px;
    padding: 9px 11px;
    border-radius: 9px;
    background: var(--shy-grey-50);
    font-size: 11.5px;
    font-weight: 300;
    line-height: 1.55;
    color: var(--fg-2);
  }

  .close {
    flex: none;
    width: 28px;
    height: 28px;
    border: none;
    border-radius: 8px;
    background: none;
    color: var(--fg-2);
    font-size: 14px;
    cursor: pointer;

    &:hover {
      background: var(--shy-grey-50);
      color: var(--fg-1);
    }
  }
`;

const Scroller = styled.div`
  flex: 1;
  overflow-y: auto;
  border-top: 1px solid var(--border-1);
`;

const Row = styled.div<{ dimmed?: boolean }>`
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 12px 26px;
  border-bottom: 1px solid var(--border-1);
  opacity: ${({ dimmed }) => (dimmed ? 0.6 : 1)};
  /*
   * Les actions passent a la ligne quand elles ne tiennent plus a cote du texte.
   * Le chevauchement de pointages en porte trois : sans cela elles ecrasaient la
   * description a cent trente pixels, un mot par ligne. align-items s'applique par
   * ligne de flex, donc le cas courant a une ou deux actions reste centre.
   */
  flex-wrap: wrap;

  &:last-child {
    border-bottom: none;
  }

  .who {
    /* Une base large : le texte garde sa place et pousse les actions plus bas
       plutot que de se laisser comprimer. */
    flex: 1 1 320px;
    min-width: 260px;
    display: flex;
    flex-direction: column;
    gap: 3px;
  }

  .name {
    font-size: 13px;
    font-weight: 500;
    color: var(--fg-1);
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .what {
    font-size: 11.5px;
    font-weight: 300;
    color: var(--fg-2);
  }

  .days {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
    margin-top: 2px;
  }
`;

const Day = styled.button`
  border: 1px solid var(--border-1);
  border-radius: 6px;
  background: #fff;
  padding: 2px 7px;
  font-size: 11px;
  font-weight: 400;
  font-variant-numeric: tabular-nums;
  color: var(--fg-2);
  cursor: pointer;

  &:hover {
    border-color: var(--shy-green);
    color: var(--shy-green-dark);
  }
`;

/**
 * Une ligne par sujet, sous le nom de la personne.
 *
 * Certains controles portent plusieurs sujets pour la meme personne, chacun avec sa
 * propre correction : deux Dimona sans prestation, deux chevauchements de pointage. La
 * ligne groupee n'en nommait qu'un et retirait l'action a tout le monde des qu'il y en
 * avait deux, alors que l'entete comptait bien les deux.
 */
const SubjectLine = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 3px;
`;

const InlineFix = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 6px;

  input {
    width: 190px;
    border: 1px solid var(--border-1);
    border-radius: 8px;
    padding: 5px 9px;
    font-family: inherit;
    font-size: 12.5px;
    font-weight: 400;
    color: var(--fg-1);
    font-variant-numeric: tabular-nums;

    &:focus {
      outline: none;
      border-color: var(--shy-green);
    }
  }

  .hint {
    font-size: 11px;
    font-weight: 300;
    color: var(--fg-2);
  }
`;

const Actions = styled.div`
  /* Collees a droite quand elles partagent la ligne du texte, alignees a droite
     aussi quand elles occupent la leur. */
  margin-left: auto;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 10px;
`;

const WaiverBox = styled.div`
  display: flex;
  flex-direction: column;
  gap: 9px;
  padding: 14px 26px 16px;
  background: var(--shy-grey-25, #fafafa);
  border-bottom: 1px solid var(--border-1);

  .hint {
    font-size: 11.5px;
    font-weight: 300;
    color: var(--fg-2);
  }

  textarea {
    min-height: 62px;
    resize: vertical;
    border: 1px solid var(--border-1);
    border-radius: 10px;
    padding: 9px 11px;
    font-family: inherit;
    font-size: 12.5px;
    font-weight: 300;
    color: var(--fg-1);

    &:focus {
      outline: none;
      border-color: var(--shy-green);
    }
  }
`;

const Footer = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 15px 26px;
  border-top: 1px solid var(--border-1);

  .note {
    font-size: 11.5px;
    font-weight: 300;
    color: var(--fg-2);
  }
`;

const State = styled.div`
  padding: 34px 12px 40px;
  text-align: center;
  font-size: 13px;
  font-weight: 300;
  color: var(--fg-2);
`;

/**
 * L'ecran des declarations dimona, cadre sur le mois et sur la personne : la fiche
 * du collaborateur ouvrait son onglet dimona sur le mois courant, donc vide quand
 * on cloture le mois precedent.
 */
const dimonaStatement = (month: string, recordId?: number) => {
  const params = new URLSearchParams({
    start: moment(month).startOf('month').format('YYYY-MM-DD'),
    end: moment(month).endOf('month').format('YYYY-MM-DD'),
    states: 'all',
  });

  if (recordId) {
    params.set('users', String(recordId));
  }

  return `/app/documents/dimona/statement?${params.toString()}`;
};

/**
 * Un collaborateur desactive ne s'ouvre plus nulle part : ni ses dimona, ni sa
 * fiche. Le seul geste possible est de le reactiver, alors le lien y mene.
 */
const DEACTIVATED_USERS = '/app/settings/general/deactivated-users';

/**
 * Le reglage d'un code d'absence, drawer ouvert sur ce code.
 *
 * La page des absences lit `code` dans l'URL et ouvre le tiroir du code qui porte ce
 * shortcode : sans lui, on arrive sur une liste ou il faut retrouver le code a la main.
 */
const dayoffMapping = (code: string) => `/app/settings/hr/dayoffs?code=${encodeURIComponent(code)}`;

/** Ou se corrige l'anomalie d'une personne, controle par controle. */
const personTarget = (
  check: ClosingCheckCode,
  recordId: number,
  month: string,
  date?: string | null,
  deactivated?: boolean,
  code?: string | null,
) => {
  if (deactivated) {
    return DEACTIVATED_USERS;
  }

  switch (check) {
    case 'timesheet_not_validated':
      return periodSummaryDetailUrl(String(recordId), moment(month).startOf('month').unix());
    case 'missing_contract':
    case 'missing_ssa_number':
    // Le numero de contrat se corrige sur la fiche du collaborateur, cote secretariat social.
    case 'contract_number_mismatch':
      return `/app/team/collaborators/${recordId}/profile`;
    case 'dimona_missing':
    case 'dimona_without_work':
      return dimonaStatement(month, recordId);
    // La correction, c'est le mapping du code. Les journees restent cliquables une par
    // une vers la fiche de prestations, pour voir ce qui le porte.
    case 'unmapped_code':
      return code
        ? dayoffMapping(code)
        : periodSummaryDetailUrl(String(recordId), moment(month).startOf('month').unix());
    case 'clocking_not_closed':
    case 'clocking_spanning_two_days':
    case 'clocking_overlap':
    // Le pointage manquant s'ajoute au meme endroit, sur le jour du shift.
    case 'shift_without_clocking':
      // La semaine du pointage, et seulement la personne concernee : l'ecran des
      // pointages liste toute l'equipe, la retrouver a la main annule le gain.
      return `/app/clockings/${date ?? moment(month).startOf('month').format('YYYY-MM-DD')}?recordId=${recordId}`;
    default:
      return null;
  }
};

/** Le planning hebdomadaire ouvert sur la semaine d'une journee. */
const weekScheduleUrl = (day: string): string => `/app/hours/manage/week/${moment(day).format('YYYY-MM-DD')}`;

/**
 * Les pointages qui se chevauchent, chacun avec ses heures.
 *
 * Le controle nomme le pointage fautif et celui qu'il recouvre : les deux sont
 * offerts a la suppression, puisque rien dans la donnee ne dit lequel est le bon.
 * Un pointage jamais ferme s'affiche sans heure de fin plutot que d'etre cache.
 */
const overlappingClockings = (subject?: ClosingSubject | null): { id: number; label: string }[] => {
  if (!subject?.clockingId) {
    return [];
  }

  const hours = (start?: string | null, end?: string | null) =>
    `${start ? moment(start).format('HH:mm') : '?'}-${end ? moment(end).format('HH:mm') : '?'}`;

  const clockings = [{ id: subject.clockingId, label: hours(subject.clockingStart, subject.clockingEnd) }];

  if (subject.otherClockingId) {
    clockings.push({ id: subject.otherClockingId, label: hours(subject.otherStart, subject.otherEnd) });
  }

  return clockings;
};

/**
 * Les controles dont chaque sujet se corrige separement, donc se lit sur sa propre ligne.
 *
 * Ailleurs, un sujet de plus n'est qu'une journee de plus du meme probleme et la ligne
 * groupee suffit. Ici chaque sujet est une declaration ou un chevauchement distinct, avec
 * son propre bouton : les fondre en une ligne en cachait et en desactivait l'action.
 */
const PER_SUBJECT_CHECKS: ClosingCheckCode[] = [
  'dimona_without_work',
  'clocking_overlap',
  'clocking_not_closed',
  'shift_without_clocking',
];

/** De quoi distinguer deux sujets de la meme personne, sans dependre de l'ordre recu. */
const subjectKey = (subject: ClosingSubject, index: number): string =>
  String(subject.dimonaId ?? subject.clockingId ?? subject.shiftId ?? index);

const ACTION_LABEL_KEYS: Partial<Record<ClosingCheckCode, string>> = {
  contract_number_mismatch: 'payroll.check-modal.actions.open-sheet',
  timesheet_not_validated: 'payroll.check-modal.actions.open-sheet',
  missing_contract: 'payroll.check-modal.actions.open-hr-sheet',
  missing_ssa_number: 'payroll.check-modal.actions.open-hr-sheet',
  dimona_missing: 'payroll.check-modal.actions.open-dimona',
  dimona_without_work: 'payroll.check-modal.actions.open-dimona',
  unmapped_code: 'payroll.check-modal.actions.map-code',
  clocking_not_closed: 'payroll.check-modal.actions.open-clocking',
  clocking_spanning_two_days: 'payroll.check-modal.actions.open-clocking',
  clocking_overlap: 'payroll.check-modal.actions.open-clocking',
  shift_without_clocking: 'payroll.check-modal.actions.open-clocking',
};

/** 12.5 -> "12h30", 4 -> "4h". Les heures de paie se lisent ainsi, pas en decimal. */
const asHours = (hours: number) => {
  const minutes = Math.round(hours * 60);
  const rest = minutes % 60;

  return `${Math.floor(minutes / 60)}h${rest === 0 ? '' : String(rest).padStart(2, '0')}`;
};

/**
 * Les codes non reconnus d'une personne : le code, ses heures, et les journees qui le
 * portent. Sans cela la ligne disait "1 point a traiter", ce qui ne dit ni quel code ni
 * quand, alors que c'est exactement ce qu'il faut pour aller le corriger.
 */
const unmappedCodeLines = (subjects: ClosingSubject[]) => {
  const codes = new Map<string, { hours: number; days: Record<string, number> }>();

  subjects.forEach((subject) => {
    Object.entries(subject.codes ?? {}).forEach(([code, hours]) => {
      const entry = codes.get(code) ?? { hours: 0, days: {} };

      entry.hours += hours;
      Object.entries(subject.codeDates?.[code] ?? {}).forEach(([day, dayHours]) => {
        entry.days[day] = (entry.days[day] ?? 0) + dayHours;
      });
      codes.set(code, entry);
    });
  });

  return [...codes.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([code, entry]) => ({
      code,
      hours: entry.hours,
      days: Object.keys(entry.days).sort(),
      hoursByDay: entry.days,
    }));
};

/**
 * Les codes non reconnus, regroupes par code.
 *
 * Trois lignes pour un seul code manquant font croire a trois problemes : c'est le
 * meme mapping qui les corrige tous. Le code porte donc l'action, et les personnes
 * qui le portent sont listees dessous.
 */
const groupByCode = (subjects: ClosingSubject[], noName: string) => {
  const byCode = new Map<
    string,
    { code: string; hours: number; people: { recordId: number | null; name: string; hours: number; days: string[] }[] }
  >();

  subjects.forEach((subject) => {
    Object.entries(subject.codes ?? {}).forEach(([code, hours]) => {
      const entry = byCode.get(code) ?? { code, hours: 0, people: [] };
      const days = Object.keys(subject.codeDates?.[code] ?? {}).sort();

      entry.hours += hours;
      entry.people.push({
        recordId: subject.recordId,
        name: subject.name ?? noName,
        hours,
        days,
      });
      byCode.set(code, entry);
    });
  });

  return [...byCode.values()].sort((left, right) => left.code.localeCompare(right.code));
};

interface Group {
  key: string;
  recordId: number | null;
  name: string;
  subjects: ClosingSubject[];
}

/** Une personne, ses journees. Sans nom ni identifiant, la ligne reste seule. */
const groupSubjects = (subjects: ClosingSubject[], noName: string): Group[] => {
  const groups = new Map<string, Group>();

  subjects.forEach((subject, index) => {
    const key = subject.recordId ? `r${subject.recordId}` : `s${index}`;
    const group = groups.get(key);

    if (group) {
      group.subjects.push(subject);

      return;
    }

    groups.set(key, {
      key,
      recordId: subject.recordId,
      name: subject.name ?? noName,
      subjects: [subject],
    });
  });

  return [...groups.values()].sort((left, right) => left.name.localeCompare(right.name));
};

interface Week {
  /** Les jours a verrouiller : la semaine ramenee au mois affiche. */
  start: string;
  end: string;
  /** La semaine ISO entiere, celle qu'on nomme a l'ecran. */
  weekStart: string;
  weekEnd: string;
  locked: boolean;
}

/**
 * Les semaines qui touchent le mois, avec leur etat reel. Le payload de cloture
 * n'en donne que le compte, et un gestionnaire a besoin de savoir laquelle.
 */
/**
 * Les semaines qui touchent le mois, et si elles sont gelees.
 *
 * Les deux bouts sont ramenes au mois : les jours des mois voisins relevent de leur
 * propre cloture. Les exiger ici demandait a qui cloture juillet de geler les
 * premiers jours d'aout, un mois que personne n'a encore valide. `start` et `end`
 * portent donc les jours a verrouiller, `weekStart` et `weekEnd` la semaine
 * complete, qui est ce qu'on affiche.
 */
const buildWeeks = (month: string, frozen: Record<string, boolean>): Week[] => {
  const monthStart = moment(month).startOf('month');
  const monthEnd = moment(month).endOf('month');
  const weeks: Week[] = [];
  const cursor = monthStart.clone().startOf('isoWeek');

  while (cursor.isSameOrBefore(monthEnd, 'day')) {
    const weekEnd = cursor.clone().endOf('isoWeek');
    const from = moment.max(cursor.clone(), monthStart.clone());
    const to = moment.min(weekEnd.clone(), monthEnd.clone());
    let locked = true;

    for (const day = from.clone(); day.isSameOrBefore(to, 'day'); day.add(1, 'day')) {
      if (!frozen[day.format('YYYY-MM-DD')]) {
        locked = false;
        break;
      }
    }

    weeks.push({
      start: from.format('YYYY-MM-DD'),
      end: to.format('YYYY-MM-DD'),
      weekStart: cursor.format('YYYY-MM-DD'),
      weekEnd: weekEnd.format('YYYY-MM-DD'),
      locked,
    });
    cursor.add(1, 'week');
  }

  return weeks;
};

interface Props {
  check: ClosingCheck | null;
  month: string;
  /** Le secretariat social du compte : c'est son catalogue que le code doit rejoindre. */
  partnerName?: string | null;
  busy: boolean;
  error: string | null;
  onClose: () => void;
  /**
   * La personne qui lit repond de la paie qui part.
   *
   * Un preparateur garde toute la popup : la liste, les corrections en ligne, les
   * liens vers les ecrans qui reparent. Il n'a pas les actes qui engagent le mois,
   * deroger et verrouiller, que ses endpoints refuseraient de toute facon.
   */
  canApprove: boolean;
  onWaive: (check: ClosingCheckCode, reason: string, recordId?: number | null) => Promise<boolean>;
  onRevoke: (id: number) => Promise<void>;
  onLocked: () => void;
  /**
   * Revalide des fiches et rend la main quand le controle a vraiment bouge.
   *
   * La validation de masse part en batch de jobs : recharger tout de suite relit
   * l'etat d'avant, et l'alerte restait a l'ecran jusqu'a un rechargement manuel.
   * C'est l'ecran qui attend, lui seul voit l'etat arriver.
   */
  onRevalidate: (recordIds: number[], code: string) => Promise<boolean>;
}

const ClosingCheckModal: React.FC<Props> = ({
  check,
  month,
  partnerName,
  busy,
  error,
  canApprove,
  onClose,
  onWaive,
  onRevoke,
  onLocked,
  onRevalidate,
}) => {
  const { t } = useTranslation();
  const history = useHistory();
  const { dayoffs, activeDepartmentId } = useAppState();
  const [waiving, setWaiving] = useState<string | null>(null);
  /** La revalidation en cours, par code : le bouton dit ce qu'il fait. */
  const [revalidating, setRevalidating] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [weeks, setWeeks] = useState<Week[] | null>(null);
  const [locking, setLocking] = useState<string | null>(null);
  const [fixing, setFixing] = useState<number | null>(null);
  const [fixError, setFixError] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  /**
   * Les annulations parties dans cette session. L'ONSS repond plus tard, donc la
   * ligne reste dans la liste : sans cette trace, le bouton se represente a
   * l'identique et rien ne dit que la demande est deja envoyee.
   */
  const [cancelled, setCancelled] = useState<Record<number, true>>({});

  const isWeeks = check?.check === 'week_not_locked';

  /**
   * Les deux perimetres doivent etre geles pour qu'une semaine compte comme figee,
   * exactement comme le back en juge : sinon l'ecran afficherait verrouillee une
   * semaine dont les pointages bougent encore.
   */
  const loadWeeks = async (): Promise<Week[]> => {
    try {
      // La derniere semaine du mois deborde souvent sur le suivant, et ces jours-la
      // comptent pour le verdict : sans l'etat du mois suivant, la popup affichait
      // "a verrouiller" une semaine que le back tenait deja pour gelee, et le bouton
      // ne changeait donc rien.
      const straddles = !moment(month).endOf('month').isSame(moment(month).endOf('month').endOf('isoWeek'), 'day');
      const states = await Promise.all([
        getLockState(month),
        straddles ? getLockState(moment(month).add(1, 'month').format('YYYY-MM')) : Promise.resolve(null),
      ]);
      const frozen: Record<string, boolean> = {};

      states.forEach((state) => {
        if (!state) return;
        Object.values(state.scopes).forEach((scope) => {
          Object.entries(scope.days).forEach(([date, locked]) => {
            frozen[date] = (frozen[date] ?? true) && locked;
          });
        });
      });

      return buildWeeks(month, frozen);
    } catch (exception) {
      return [];
    }
  };

  useEffect(() => {
    setWaiving(null);
    setReason('');
    setDrafts({});
    setFixError(null);
    setCancelled({});

    if (!isWeeks) {
      setWeeks(null);

      return;
    }

    let cancelled = false;
    loadWeeks().then((rows) => {
      if (!cancelled) setWeeks(rows);
    });

    return () => {
      cancelled = true;
    };
  }, [check?.check, month, isWeeks]);

  if (!check) {
    return null;
  }

  const groups = groupSubjects(check.subjects, t('payroll.check-modal.no-name'));
  const isCodes = check.check === 'unmapped_code';
  const codeGroups = isCodes ? groupByCode(check.subjects, t('payroll.check-modal.no-name')) : [];
  /** Le nom de l'absence qui porte ce code, pour que la ligne se lise sans decodeur. */
  const absenceName = (code: string) =>
    dayoffs?.find((dayoff: IDayoff & { shortcode?: string }) =>
      [dayoff.shortCode, dayoff.shortcode].some(
        (value) => (value ?? '').trim().toLowerCase() === code.trim().toLowerCase(),
      ),
    )?.name ?? null;
  // Quand tous les sujets portent la meme phrase, elle est deja dite dans l'entete :
  // la repeter sur chaque ligne noie le seul renseignement utile, le nom.
  const repeatedDetail =
    check.subjects.length > 1 && new Set(check.subjects.map((subject) => subject.detail)).size === 1;
  const waiverOf = (recordId: number | null) =>
    (check.waivers ?? []).find((waiver) => (waiver.recordId ?? null) === recordId) ?? null;
  const wholeWaiver = waiverOf(null);

  const route = CHECK_ROUTES[check.check];
  // L'ecran ou se regle toute une famille, sauf quand c'est un ecran reserve : un
  // preparateur n'a pas cette route et tomberait sur un 404.
  const globalRoute = route && (canApprove || !isApproverScreen(route.to)) ? route : undefined;
  // Une seule ligne, qui porte deja son "Déroger" : la dérogation globale du pied
  // ferait exactement la même chose, au même endroit, deux fois.
  const singleWaivableRow = !isWeeks && groups.length === 1 && groups[0].recordId !== null;

  const submit = async (recordId: number | null) => {
    if (!(await onWaive(check.check, reason.trim(), recordId))) {
      return;
    }

    setWaiving(null);
    setReason('');
  };

  const lockWeek = async (week: Week) => {
    setLocking(week.start);
    try {
      await saveLock({
        scopes: ['planning', 'clocking'],
        granularity: 'week',
        effect: 'lock',
        startDate: week.start,
        endDate: week.end,
        source: 'closing',
      });
      setWeeks(await loadWeeks());
      onLocked();
    } finally {
      setLocking(null);
    }
  };

  /**
   * L'heure saisie devient une fin complete. Une heure anterieure au debut du
   * pointage tombe le lendemain : c'est le cas de toutes les nuits, ou l'on pointe
   * a 21:42 pour finir a 05:30.
   */
  const endFromTime = (subject: ClosingSubject, time: string): string | null => {
    if (!/^\d{2}:\d{2}$/.test(time) || !subject.clockingStart) {
      return null;
    }

    const start = moment(subject.clockingStart);
    const end = moment(`${start.format('YYYY-MM-DD')} ${time}`);

    return (end.isAfter(start) ? end : end.add(1, 'day')).format('YYYY-MM-DD HH:mm');
  };

  /**
   * Revalide les fiches qui portent un code.
   *
   * Le controle lit les fiches deja validees, et une fiche validee est figee : mapper
   * le code ne change rien tant que la fiche n'a pas ete revalidee. Ce bouton fait
   * exactement ce geste, sur les seules personnes concernees.
   */
  const revalidate = async (code: string, recordIds: number[]) => {
    if (recordIds.length === 0 || !activeDepartmentId) {
      return;
    }

    setRevalidating(code);

    try {
      const cleared = await onRevalidate(recordIds, code);

      message.success(
        cleared
          ? t(
              recordIds.length > 1
                ? 'payroll.check-modal.revalidated-many'
                : 'payroll.check-modal.revalidated-one',
              { count: recordIds.length, code },
            )
          : // Le batch tourne encore : on ne pretend pas que c'est fait.
            t(
              recordIds.length > 1
                ? 'payroll.check-modal.revalidation-started-many'
                : 'payroll.check-modal.revalidation-started-one',
              { count: recordIds.length },
            ),
      );
    } catch (exception) {
      message.error(t('payroll.check-modal.error-revalidate'));
    } finally {
      setRevalidating(null);
    }
  };

  const go = (to: string) => {
    onClose();
    history.push(to);
  };

  /**
   * Les deux corrections que la cloture peut faire elle-meme, avec les endpoints de
   * la page des pointages : meme journal de modifications, et meme refus si la
   * periode est verrouillee.
   */
  const runFix = async (clockingId: number, action: () => Promise<void>) => {
    setFixing(clockingId);
    setFixError(null);
    try {
      await action();
      onLocked();
    } catch (exception) {
      const status = (exception as { status?: number })?.status;
      const message = (exception as { response?: { message?: string } })?.response?.message;

      setFixError(
        status === 423
          ? t('payroll.check-modal.error-locked')
          : status === 422
          ? message ?? t('payroll.check-modal.error-value-refused')
          : t('payroll.check-modal.error-fix'),
      );
    } finally {
      setFixing(null);
    }
  };

  const waiverForm = (recordId: number | null, placeholder: string) => (
    <WaiverBox>
      <span className="hint">
        {t('payroll.check-modal.waiver-hint')}
      </span>
      <textarea value={reason} onChange={(event) => setReason(event.target.value)} placeholder={placeholder} />
      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
        <Btn
          type="button"
          variant="primary"
          disabled={busy || reason.trim().length < 3}
          onClick={() => submit(recordId)}
        >
          {t('payroll.check-modal.waiver-save')}
        </Btn>
        <LinkBtn
          type="button"
          onClick={() => {
            setWaiving(null);
            setReason('');
          }}
        >
          {t('payroll.check-modal.cancel')}
        </LinkBtn>
      </div>
    </WaiverBox>
  );

  return (
    <Modal
      visible
      onCancel={onClose}
      footer={null}
      closable={false}
      centered
      destroyOnClose
      width={780}
      bodyStyle={{ padding: 0, borderRadius: 16, overflow: 'hidden' }}
    >
      <Shell>
        <Header>
          <div className="titles">
            <span className="title">
              {check.count === 0
                ? t('payroll.check-modal.all-clear')
                : isCodes
                ? `${codeGroups.length} ${checkTitle(t, check.check, codeGroups.length)}`
                : `${check.count} ${checkTitle(t, check.check, check.count)}`}
              {check.count === 0 ? (
                <Pill tone="success">{t('payroll.check-modal.settled')}</Pill>
              ) : check.blocking ? (
                <Pill tone="danger">{t('payroll.check-modal.blocking')}</Pill>
              ) : (
                <Pill tone="warning">{t('payroll.check-modal.warning')}</Pill>
              )}
              {check.waived && <Pill tone="neutral">{t('payroll.check-modal.waived')}</Pill>}
            </span>
            <span className="subtitle">
              {check.count === 0 ? t('payroll.check-modal.no-longer-blocking') : check.detail ?? checkDetail(t, check.check)}
            </span>
            {check.count > 0 && checkHelp(t, check.check) && (
              <span className="help">{checkHelp(t, check.check)}</span>
            )}
          </div>
          <button type="button" className="close" onClick={onClose} aria-label={t('payroll.close')}>
            <FontAwesomeIcon icon={faXmark} />
          </button>
        </Header>

        <Scroller>
          {isWeeks && weeks === null && (
            <State>
              <Spinner size={22} />
            </State>
          )}

          {isWeeks &&
            weeks?.map((week) => (
              <Row key={week.weekStart} dimmed={week.locked}>
                <div className="who">
                  <span className="name">
                    {t('payroll.check-modal.week-number', { number: moment(week.weekStart).isoWeek() })}
                    {week.locked && <Pill tone="success">{t('payroll.check-modal.week-locked')}</Pill>}
                  </span>
                  <span className="what">
                    {t('payroll.check-modal.week-range', {
                      from: moment(week.start).format('DD/MM'),
                      to: moment(week.end).format('DD/MM/YYYY'),
                    })}
                    {/* La semaine deborde du mois : on dit ce qui sera gele, et que le
                        reste appartient a la cloture du mois voisin. */}
                    {(week.start !== week.weekStart || week.end !== week.weekEnd) && (
                      <>
                        {' '}
                        ·{' '}
                        {t('payroll.check-modal.week-straddle', {
                          from: moment(week.weekStart).format('DD/MM'),
                          to: moment(week.weekEnd).format('DD/MM'),
                        })}
                      </>
                    )}
                  </span>
                </div>
                <Actions>
                  {!week.locked && canApprove && (
                    <Btn
                      type="button"
                      variant="primary"
                      disabled={locking === week.start}
                      onClick={() => lockWeek(week)}
                    >
                      <FontAwesomeIcon icon={faLock} style={{ fontSize: 10 }} />
                      {locking === week.start ? t('payroll.check-modal.locking') : t('payroll.check-modal.lock')}
                    </Btn>
                  )}
                  {canApprove && (
                    <LinkBtn type="button" onClick={() => go('/app/payroll/locking')}>
                      {t('payroll.check-modal.open-locking')}
                    </LinkBtn>
                  )}
                </Actions>
              </Row>
            ))}

          {!isWeeks && groups.length === 0 && <State>{check.detail ?? checkDetail(t, check.check)}</State>}

          {isCodes &&
            codeGroups.map((entry) => (
              <Row key={entry.code}>
                <div className="who">
                  <span className="name">
                    {t('payroll.check-modal.code-label', { code: entry.code })}
                    {absenceName(entry.code) ? ` (${absenceName(entry.code)})` : ''}{' '}
                    {t('payroll.check-modal.unlinked-code-suffix', {
                      partner: partnerName ?? t('payroll.check-modal.default-partner'),
                    })}
                  </span>
                  <span className="what">
                    {t(
                      entry.people.length > 1
                        ? 'payroll.check-modal.code-total-many'
                        : 'payroll.check-modal.code-total-one',
                      { hours: asHours(entry.hours), count: entry.people.length },
                    )}
                  </span>
                  {entry.people.map((person) => (
                    <span className="what" key={`${entry.code}-${person.recordId}-${person.name}`}>
                      <strong style={{ fontWeight: 600 }}>{person.name}</strong> : {asHours(person.hours)}
                      {person.days.length > 0 && ' · '}
                      {/* Chaque journee ouvre le planning de sa semaine : c'est la que le code se voit et se corrige. */}
                      {person.days.map((day, index) => (
                        <React.Fragment key={day}>
                          {index > 0 && ', '}
                          <Tooltip title={t('payroll.check-modal.open-week-schedule')}>
                            <LinkBtn type="button" onClick={() => go(weekScheduleUrl(day))}>
                              {moment(day).format('DD/MM')}
                            </LinkBtn>
                          </Tooltip>
                        </React.Fragment>
                      ))}
                    </span>
                  ))}
                </div>
                <Actions>
                  <Btn type="button" variant="primary" onClick={() => go(dayoffMapping(entry.code))}>
                    {t('payroll.check-modal.actions.map-code')}
                    <FontAwesomeIcon icon={faArrowRight} style={{ fontSize: 10 }} />
                  </Btn>
                  {/* Une fiche validee est figee : sans revalidation, le mapping ne change
                      rien a ce qui partira en paie. */}
                  <LinkBtn
                    type="button"
                    onClick={() =>
                      revalidate(
                        entry.code,
                        entry.people
                          .map((person) => person.recordId)
                          .filter((recordId): recordId is number => recordId !== null),
                      )
                    }
                  >
                    {revalidating === entry.code
                      ? t('payroll.check-modal.revalidating')
                      : t('payroll.check-modal.revalidate-sheets')}
                  </LinkBtn>
                </Actions>
              </Row>
            ))}

          {!isWeeks &&
            !isCodes &&
            groups.map((group) => {
              const waiver = group.recordId === null ? null : waiverOf(group.recordId);
              const deactivated = group.subjects.some((entry) => entry.deactivated);
              // Le premier code non reconnu de la personne : c'est celui que le bouton
              // de la ligne va mapper.
              const firstCode = unmappedCodeLines(group.subjects)[0]?.code ?? null;
              const target =
                group.recordId === null
                  ? null
                  : personTarget(check.check, group.recordId, month, group.subjects[0]?.date, deactivated, firstCode);
              const days = group.subjects.map((entry) => entry.date).filter(Boolean) as string[];
              /*
               * Ne sert plus qu'au numero de contrat et au numero national : ces deux
               * saisies portent sur la personne, pas sur une journee, et le back n'en
               * emet qu'un sujet par personne. Tout ce qui se corrige sujet par sujet
               * passe par `perSubject`, ou une personne peut en avoir plusieurs.
               */
              const subject = group.subjects.length === 1 ? group.subjects[0] : null;
              // Les sujets qui se corrigent un par un, deplies sous le nom.
              const perSubject = PER_SUBJECT_CHECKS.includes(check.check) ? group.subjects : [];

              return (
                <React.Fragment key={group.key}>
                  <Row dimmed={!!waiver || !!wholeWaiver}>
                    <div className="who">
                      <span className="name">
                        {group.name}
                        {deactivated && (
                          <Tooltip title={t('payroll.check-modal.deactivated-tooltip')}>
                            <span>
                              <Pill tone="danger">{t('payroll.check-modal.deactivated')}</Pill>
                            </span>
                          </Tooltip>
                        )}
                        {(waiver || wholeWaiver) && (
                          <Pill tone="neutral">{t('payroll.check-modal.waived')}</Pill>
                        )}
                      </span>
                      {check.check === 'unmapped_code' ? (
                        unmappedCodeLines(group.subjects).map((entry) => (
                          <React.Fragment key={entry.code}>
                            <span className="what">
                              {t('payroll.check-modal.code-word')} <strong>{entry.code}</strong> :{' '}
                              {asHours(entry.hours)}
                              {entry.days.length > 0 &&
                                ` ${t(
                                  entry.days.length > 1
                                    ? 'payroll.check-modal.over-days-many'
                                    : 'payroll.check-modal.over-days-one',
                                  { count: entry.days.length },
                                )}`}
                              {' · '}
                              {/* Le reglage de ce code precis, pas la liste entiere des absences. */}
                              <LinkBtn
                                type="button"
                                style={{ fontWeight: 600 }}
                                onClick={() => go(dayoffMapping(entry.code))}
                              >
                                {t('payroll.check-modal.map-this-code')}
                              </LinkBtn>
                            </span>
                            {entry.days.length > 0 && (
                              <span className="days">
                                {entry.days.slice(0, 12).map((day) => (
                                  <Tooltip
                                    key={day}
                                    title={`${t('payroll.check-modal.hours-that-day', {
                                      hours: asHours(entry.hoursByDay[day]),
                                    })} · ${t('payroll.check-modal.open-week-schedule')}`}
                                  >
                                    {/* La journee ouvre le planning de sa semaine ; la fiche reste sur l'action de la ligne. */}
                                    <Day type="button" onClick={() => go(weekScheduleUrl(day))}>
                                      {moment(day).format('DD/MM')}
                                    </Day>
                                  </Tooltip>
                                ))}
                                {entry.days.length > 12 && <span className="what">+{entry.days.length - 12}</span>}
                              </span>
                            )}
                          </React.Fragment>
                        ))
                      ) : perSubject.length > 0 ? (
                        perSubject.map((entry, index) => {
                          /*
                           * La saisie appartient au sujet, pas a la personne : une meme
                           * personne peut avoir deux pointages ouverts, et une clef par
                           * groupe leur faisait partager la meme heure de fin.
                           */
                          const line = `${group.key}:${subjectKey(entry, index)}`;
                          const plannedEnd = entry.plannedEnd ? moment(entry.plannedEnd).format('HH:mm') : '';
                          const actionable = !waiver && !wholeWaiver;

                          return (
                          <React.Fragment key={line}>
                            <SubjectLine>
                              <span className="what">{entry.detail ?? t('payroll.check-modal.point-to-handle')}</span>
                              {actionable &&
                                check.check === 'dimona_without_work' &&
                                entry.dimonaId &&
                                (cancelled[entry.dimonaId] || entry.cancellationRequested ? (
                                  <Pill tone="neutral">{t('payroll.check-modal.cancellation-pending')}</Pill>
                                ) : (
                                  <Btn
                                    type="button"
                                    variant="danger"
                                    disabled={fixing === entry.dimonaId}
                                    onClick={() => {
                                      if (
                                        !window.confirm(
                                          t('payroll.check-modal.confirm-cancel-dimona', { name: group.name }),
                                        )
                                      ) {
                                        return;
                                      }
                                      runFix(entry.dimonaId!, async () => {
                                        await cancelDimona(entry.dimonaId!);
                                        setCancelled((current) => ({ ...current, [entry.dimonaId!]: true }));
                                        message.success(t('payroll.check-modal.cancellation-requested'));
                                      });
                                    }}
                                  >
                                    <FontAwesomeIcon icon={faTrash} style={{ fontSize: 10 }} />
                                    {fixing === entry.dimonaId
                                      ? t('payroll.check-modal.sending')
                                      : t('payroll.check-modal.cancel-dimona')}
                                  </Btn>
                                ))}
                              {/* Un bouton par pointage en cause : "supprimer le doublon" ne
                                  disait pas lequel des deux partait, et seul l'etablissement
                                  sait lequel est le vrai. Chacun est nomme par ses heures. */}
                              {actionable &&
                                check.check === 'clocking_overlap' &&
                                overlappingClockings(entry).map((clocking) => (
                                  <Btn
                                    key={clocking.id}
                                    type="button"
                                    disabled={fixing === clocking.id}
                                    onClick={() => {
                                      if (
                                        !window.confirm(
                                          t('payroll.check-modal.confirm-delete-clocking', {
                                            name: group.name,
                                            date: moment(entry.date).format('DD/MM/YYYY'),
                                            clocking: clocking.label,
                                          }),
                                        )
                                      ) {
                                        return;
                                      }
                                      runFix(clocking.id, () => deleteClocking(clocking.id));
                                    }}
                                  >
                                    <FontAwesomeIcon icon={faTrash} style={{ fontSize: 10 }} />
                                    {fixing === clocking.id
                                      ? t('payroll.check-modal.deleting')
                                      : t('payroll.check-modal.delete-clocking', { clocking: clocking.label })}
                                  </Btn>
                                ))}
                            </SubjectLine>
                            {/* L'heure de fin se saisit sous le pointage qu'elle ferme :
                                elle ne tiendrait pas sur la ligne, et deux pointages
                                ouverts le meme mois demandent deux heures differentes. */}
                            {actionable && check.check === 'clocking_not_closed' && entry.clockingId && (
                              <>
                                <span className="what">
                                  {entry.plannedStart && entry.plannedEnd
                                    ? t('payroll.check-modal.planned-shift', {
                                        from: moment(entry.plannedStart).format('HH:mm'),
                                        to: moment(entry.plannedEnd).format('HH:mm'),
                                        suffix: moment(entry.plannedEnd).isSame(moment(entry.plannedStart), 'day')
                                          ? ''
                                          : ` ${t('payroll.check-modal.next-day')}`,
                                      })
                                    : t('payroll.check-modal.no-shift-that-day')}
                                </span>
                                <InlineFix>
                                  <input
                                    type="time"
                                    value={drafts[line] ?? plannedEnd}
                                    onChange={(event) =>
                                      setDrafts((current) => ({ ...current, [line]: event.target.value }))
                                    }
                                  />
                                  <Btn
                                    type="button"
                                    variant="primary"
                                    disabled={fixing === entry.clockingId}
                                    onClick={() => {
                                      const end = endFromTime(entry, drafts[line] ?? plannedEnd);

                                      if (!end) {
                                        setFixError(t('payroll.check-modal.end-time-required'));

                                        return;
                                      }

                                      runFix(entry.clockingId!, () => closeClockingAt(entry.clockingId!, end));
                                    }}
                                  >
                                    {fixing === entry.clockingId
                                      ? t('payroll.check-modal.closing')
                                      : t('payroll.check-modal.close-clocking')}
                                  </Btn>
                                </InlineFix>
                              </>
                            )}
                            {entry.dimonaId && cancelled[entry.dimonaId] && !entry.cancellationRequested && (
                              <span className="what">{t('payroll.check-modal.cancellation-note')}</span>
                            )}
                          </React.Fragment>
                          );
                        })
                      ) : (
                        <span className="what">
                          {days.length > 1
                            ? t('payroll.check-modal.days-concerned', { count: days.length })
                            : repeatedDetail
                            ? t(
                                group.subjects.length > 1
                                  ? 'payroll.check-modal.points-to-handle-many'
                                  : 'payroll.check-modal.points-to-handle-one',
                                { count: group.subjects.length },
                              )
                            : group.subjects[0]?.detail ?? t('payroll.check-modal.point-to-handle')}
                        </span>
                      )}
                      {days.length > 1 && (
                        <span className="days">
                          {days.slice(0, 12).map((day) => (
                            <Day
                              key={day}
                              type="button"
                              onClick={() =>
                                go(
                                  personTarget(check.check, group.recordId!, month, day, deactivated) ??
                                    `/app/clockings/${day}`,
                                )
                              }
                            >
                              {moment(day).format('DD/MM')}
                            </Day>
                          ))}
                          {days.length > 12 && <span className="what">+{days.length - 12}</span>}
                        </span>
                      )}
                      {check.check === 'missing_contract' &&
                        subject?.fixable &&
                        group.recordId &&
                        !waiver &&
                        !wholeWaiver && (
                          <>
                            <InlineFix>
                              <input
                                type="text"
                                placeholder={
                                  partnerName
                                    ? t('payroll.check-modal.contract-number-placeholder', { partner: partnerName })
                                    : t('payroll.check-modal.contract-number-placeholder-plain')
                                }
                                value={drafts[group.key] ?? ''}
                                onChange={(event) =>
                                  setDrafts((current) => ({ ...current, [group.key]: event.target.value }))
                                }
                              />
                              <Btn
                                type="button"
                                variant="primary"
                                disabled={
                                  fixing === group.recordId ||
                                  // Aucune forme imposee : chaque secretariat numerote a sa
                                  // facon (Acerta ecrit dix-sept chiffres, d'autres melangent
                                  // des lettres). Ceci ne garde que de la frappe accidentelle.
                                  (drafts[group.key] ?? '').trim().length < 2
                                }
                                onClick={() =>
                                  runFix(group.recordId!, () =>
                                    saveContractNumber(
                                      group.recordId!,
                                      (drafts[group.key] ?? '').trim(),
                                      month,
                                      Number(activeDepartmentId),
                                    ),
                                  )
                                }
                              >
                                {fixing === group.recordId ? t('payroll.check-modal.saving') : t('payroll.check-modal.save')}
                              </Btn>
                            </InlineFix>
                            <span className="what">
                              {t('payroll.check-modal.contract-number-help', {
                                partner: partnerName ?? t('payroll.check-modal.your-partner'),
                              })}
                            </span>
                          </>
                        )}
                      {check.check === 'missing_ssa_number' &&
                        subject?.fixable &&
                        group.recordId &&
                        !waiver &&
                        !wholeWaiver && (
                          <>
                            <InlineFix>
                              <input
                                type="text"
                                placeholder="90.01.01-123.45"
                                value={drafts[group.key] ?? ''}
                                onChange={(event) =>
                                  setDrafts((current) => ({ ...current, [group.key]: event.target.value }))
                                }
                              />
                              <Btn
                                type="button"
                                variant="primary"
                                disabled={
                                  fixing === group.recordId ||
                                  // Aucune longueur imposee : la colonne porte aussi des numeros
                                  // francais a quinze chiffres. Le back juge la cle des numeros
                                  // belges, ceci ne garde que de la faute de frappe.
                                  (drafts[group.key] ?? '').replace(/\D/g, '').length < 8
                                }
                                onClick={() =>
                                  runFix(group.recordId!, () =>
                                    saveNationalNumber(group.recordId!, (drafts[group.key] ?? '').trim()),
                                  )
                                }
                              >
                                {fixing === group.recordId ? t('payroll.check-modal.saving') : t('payroll.check-modal.save')}
                              </Btn>
                            </InlineFix>
                            {/* Sous le champ plutot qu'a cote du bouton : la ligne se lit
                                d'un trait, et la description ne pousse plus les actions. */}
                            <span className="what">{t('payroll.check-modal.ssa-number-help')}</span>
                          </>
                        )}
                      {waiver && (
                        <span className="what">
                          {t('payroll.check-modal.waived-by')}{' '}
                          <strong>{waiver.author ?? t('payroll.check-modal.a-manager')}</strong> : {waiver.reason}
                        </span>
                      )}
                    </div>
                    <Actions>
                      {canApprove &&
                        (waiver ? (
                          <LinkBtn type="button" disabled={busy} onClick={() => onRevoke(waiver.id)}>
                            {t('payroll.check-modal.lift')}
                          </LinkBtn>
                        ) : (
                          !wholeWaiver &&
                          group.recordId !== null && (
                            <LinkBtn type="button" onClick={() => setWaiving(waiving === group.key ? null : group.key)}>
                              {t('payroll.check-modal.waive')}
                            </LinkBtn>
                          )
                        ))}
                      {target && (
                        <Btn type="button" onClick={() => go(target)}>
                          {deactivated
                            ? t('payroll.check-modal.actions.see-deactivated')
                            : t(ACTION_LABEL_KEYS[check.check] ?? 'payroll.check-modal.actions.fix')}
                          <FontAwesomeIcon icon={faArrowRight} style={{ fontSize: 10 }} />
                        </Btn>
                      )}
                    </Actions>
                  </Row>
                  {waiving === group.key &&
                    waiverForm(
                      group.recordId,
                      t('payroll.check-modal.waiver-placeholder-person', { name: group.name }),
                    )}
                </React.Fragment>
              );
            })}
        </Scroller>

        {wholeWaiver && (
          <WaiverBox>
            <span className="hint">
              <FontAwesomeIcon icon={faCheck} style={{ fontSize: 10, color: 'var(--status-orange)' }} />{' '}
              {t('payroll.check-modal.whole-check-waived')}{' '}
              <strong>{wholeWaiver.author ?? t('payroll.check-modal.a-manager')}</strong> : {wholeWaiver.reason}
            </span>
            {canApprove && (
              <div>
                <LinkBtn type="button" disabled={busy} onClick={() => onRevoke(wholeWaiver.id)}>
                  {t('payroll.check-modal.lift-waiver')}
                </LinkBtn>
              </div>
            )}
          </WaiverBox>
        )}

        {waiving === '__all__' && waiverForm(null, t('payroll.check-modal.waiver-placeholder-all'))}

        <Footer>
          <span className="note" style={error || fixError ? { color: 'var(--status-red)' } : undefined}>
            {error ??
              fixError ??
              (!canApprove
                ? t('payroll.check-modal.preparer-note')
                : !check.waivable
                ? t('payroll.check-modal.not-waivable')
                : t('payroll.check-modal.waive-note'))}
          </span>
          <Actions>
            {canApprove && check.waivable && !wholeWaiver && !singleWaivableRow && (
              <LinkBtn type="button" onClick={() => setWaiving(waiving === '__all__' ? null : '__all__')}>
                {t('payroll.check-modal.waive-all')}
              </LinkBtn>
            )}
            {globalRoute && (
              <LinkBtn type="button" onClick={() => go(routeForMonth(globalRoute.to, month))}>
                {globalRoute.label}
              </LinkBtn>
            )}
            <Btn type="button" onClick={onClose}>
              {t('payroll.check-modal.close')}
            </Btn>
          </Actions>
        </Footer>
      </Shell>
    </Modal>
  );
};

export default ClosingCheckModal;
