import moment from 'moment';
import { useCallback, useState } from 'react';
import { useHistory, useLocation } from 'react-router-dom';

/**
 * Le mois de la section Paie, porte par l'URL.
 *
 * Les écrans de paie parlent tous du même mois : passer de la clôture aux fiches de
 * prestations en gardant juillet est le comportement attendu. Sans mois dans l'URL,
 * chaque écran repartait sur son propre défaut, et un clic sur un onglet ramenait
 * silencieusement au mois courant.
 *
 * Le mois s'écrit avec `replace` : changer de mois n'est pas un pas de navigation,
 * le bouton retour du navigateur doit ramener à l'écran précédent.
 */
export const usePayrollMonth = (fallback: () => string): [string, (next: string) => void] => {
  const history = useHistory();
  const { pathname, search } = useLocation();
  const asked = new URLSearchParams(search).get('month');
  const valid = asked && moment(asked, 'YYYY-MM', true).isValid() ? asked : null;

  const [month, setLocal] = useState<string>(() => valid ?? fallback());

  const setMonth = useCallback(
    (next: string) => {
      setLocal(next);

      const params = new URLSearchParams(search);
      params.set('month', next);
      history.replace(`${pathname}?${params.toString()}`);
    },
    [history, pathname, search],
  );

  return [month, setMonth];
};

/** Le jour du mois où la paie bascule sur le mois courant. */
const WORKING_MONTH_FLIP_DAY = 15;

/**
 * Le mois sur lequel la paie travaille aujourd'hui.
 *
 * Jusqu'au 14, c'est encore le mois écoulé qu'on clôture. À partir du 15 les prestations
 * du mois courant sont en cours et c'est celui-là qu'on vient regarder : arriver sur le
 * mois précédent obligeait à changer de mois à chaque ouverture de l'écran.
 *
 * Le jour se lit sur `Date` et pas sur `moment` : moment est épinglé sur UTC dans cette
 * app, et le 15 à 00h30 à Bruxelles y est encore le 14.
 */
export const payrollWorkingMonth = (): string => {
  const today = new Date();
  const month =
    today.getDate() >= WORKING_MONTH_FLIP_DAY
      ? today
      : new Date(today.getFullYear(), today.getMonth() - 1, 1);

  return `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}`;
};

/** Le mois courant de l'URL, pour les liens qui doivent le transporter. */
export const monthFromSearch = (search: string): string | null => {
  const asked = new URLSearchParams(search).get('month');

  return asked && moment(asked, 'YYYY-MM', true).isValid() ? asked : null;
};

/** Une destination de paie, avec le mois affiché s'il y en a un. */
export const withPayrollMonth = (to: string, month: string | null): string =>
  month ? `${to}${to.includes('?') ? '&' : '?'}month=${month}` : to;
