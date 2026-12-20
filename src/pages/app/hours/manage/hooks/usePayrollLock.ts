import { IScheduleDay } from '@/types/schedule-day.model';
import { useSelector } from 'react-redux';
import { InitialStateType } from '../redux/store';

/**
 * Le verrou de paie sur la periode affichee.
 *
 * L'API renvoie l'etat journee par journee dans `days`, deja filtre sur le
 * lecteur : une personne exemptee du verrou ne voit rien de bloque. Les actions
 * qui ecrivent sur toute la periode visible (dupliquer une semaine, importer un
 * modele, coller, vider une journee) s'en servent pour se griser au lieu de
 * partir chercher un refus du serveur.
 */
export const usePayrollLockedPeriod = () => {
  const days = useSelector(({ days }: InitialStateType) => days);

  const lockedDays = (days ?? []).filter((day: IScheduleDay) => day.payrollLocked);

  return {
    /** Au moins une journee de la periode affichee est figee. */
    hasLockedDay: lockedDays.length > 0,
    lockedDates: lockedDays.map((day: IScheduleDay) => day.date_string),
  };
};

/** Le message affiche sur une action grisee par le verrou. */
export const PAYROLL_LOCK_TOOLTIP =
  'Période verrouillée pour la paie : elle doit être réouverte depuis Paie > Verrouillage pour modifier ce planning.';
