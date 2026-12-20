import { Modal } from 'antd';
import moment from 'moment';
import React from 'react';

/**
 * Refus d'ecriture sur une periode verrouillee pour la paie (HTTP 423).
 *
 * Une fenetre plutot qu'un toast : le message explique pourquoi et par qui, et un
 * toast se rate en pleine action de glisser-deposer. Une seule fenetre a la fois,
 * une action groupee pouvant declencher plusieurs refus.
 *
 * Appele depuis l'intercepteur axios et depuis le helper api(), pour couvrir les
 * deux clients HTTP de l'application.
 */

export interface PayrollLockRefusal {
  message?: string;
  payrollLock?: {
    id?: number;
    scope?: string;
    granularity?: string;
    startDate?: string;
    endDate?: string;
    author?: string;
    at?: string;
    /** Tous les perimetres geles sur la periode, pas seulement celui refuse. */
    lockedScopes?: string[];
  };
}

const SCOPE_LABELS: Record<string, string> = { planning: 'les plannings', clocking: 'les pointages' };

/** "les plannings et les pointages" plutot que d'enumerer des termes techniques. */
const scopesSentence = (scopes: string[]): string => {
  const labels = scopes.map((scope) => SCOPE_LABELS[scope] ?? scope);

  if (labels.length === 0) return '';
  if (labels.length === 1) return labels[0];

  return `${labels.slice(0, -1).join(', ')} et ${labels[labels.length - 1]}`;
};

/**
 * Fenetre d'une action groupee dedupliquee par le temps, pas par un booleen : un
 * drapeau reste coince a `true` si la fenetre est detruite sans passer par ses
 * hooks, par exemple sur un changement de page, et tous les refus suivants
 * disparaissent alors en silence.
 */
const DEDUPE_WINDOW_MS = 2000;
let lastShownAt = 0;

export const isPayrollLockRefusal = (body: unknown): body is PayrollLockRefusal =>
  Boolean(body && typeof body === 'object' && (body as PayrollLockRefusal).payrollLock);

/**
 * Vrai pour une erreur HTTP refusee par le verrou de paie. Les appelants s'en
 * servent pour ne pas ajouter leur propre message : l'explication est deja
 * affichee par l'intercepteur.
 */
export const isPayrollLockError = (error: unknown): boolean => {
  const response = (error as { response?: { status?: number; data?: unknown } })?.response;

  if (response?.status !== 423) return false;

  return isPayrollLockRefusal(response.data) || isPayrollLockRefusal(response);
};

export const showPayrollLockRefusal = (body: PayrollLockRefusal): void => {
  const now = Date.now();
  if (now - lastShownAt < DEDUPE_WINDOW_MS) return;
  lastShownAt = now;

  const lock = body.payrollLock ?? {};
  const period =
    lock.startDate && lock.endDate
      ? `${moment(lock.startDate).format('DD/MM/YYYY')} au ${moment(lock.endDate).format('DD/MM/YYYY')}`
      : null;
  const scopes = scopesSentence(lock.lockedScopes ?? (lock.scope ? [lock.scope] : []));

  Modal.info({
    title: 'Période verrouillée pour la paie',
    okText: 'Compris',
    okType: 'default',
    content: (
      <div>
        <p style={{ marginBottom: 8 }}>{body.message}</p>
        {(period || scopes) && (
          <p style={{ marginBottom: 8, color: '#51657a', fontSize: 12 }}>
            {scopes ? `${scopes.charAt(0).toUpperCase()}${scopes.slice(1)} sont figés` : 'Période figée'}
            {period ? ` du ${period}` : ''}.
          </p>
        )}
        {/* La personne bloquee n'a le plus souvent pas acces a l'ecran de
            verrouillage : on lui dit a qui demander avant ou le faire. */}
        <p style={{ marginBottom: 0, color: '#51657a', fontSize: 12 }}>
          Pour modifier cette période, demandez sa réouverture
          {lock.author ? ` à ${lock.author}` : ' à un administrateur'} ou à une personne ayant accès à Paie &gt;
          Verrouillage.
        </p>
      </div>
    ),
  });
};
