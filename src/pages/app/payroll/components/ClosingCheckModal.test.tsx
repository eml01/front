import { act, cleanup, fireEvent, render } from '@testing-library/react';
import i18next from 'i18next';
import React from 'react';
import { initReactI18next } from 'react-i18next';
import frV4 from '../../../../../public/locales/fr/v4.json';
import { ClosingCheck, ClosingSubject, cancelDimona, closeClockingAt, deleteClocking } from '../api/closing';
import ClosingCheckModal from './ClosingCheckModal';

/*
 * Les libelles viennent des fichiers de traduction : sans instance i18next, t()
 * rend la clef et les assertions ci-dessous ne trouvent plus rien. On charge le
 * francais reel, ce qui fait aussi echouer le test si une clef manque.
 */
i18next.use(initReactI18next).init({
  lng: 'fr',
  resources: { fr: { translation: frV4 } },
  interpolation: { escapeValue: false },
});

/**
 * Une personne peut porter plusieurs sujets du meme controle : deux Dimona sans
 * prestation, deux chevauchements de pointage. La popup les groupe par personne, et
 * tant qu'elle ne depliait pas ce groupe, elle n'en nommait qu'un et retirait le
 * bouton de correction a tout le monde des que la personne en avait deux - alors que
 * l'entete, elle, comptait bien les deux.
 */

jest.mock('@/hooks/use-app-state', () => ({
  useAppState: () => ({ dayoffs: [], activeDepartmentId: '1' }),
}));

jest.mock('react-router-dom', () => ({
  useHistory: () => ({ push: jest.fn() }),
}));

/*
 * Les doubles se declarent dans la fabrique elle-meme : jest.mock est remonte au-dessus
 * des imports, donc une const declaree ici ne serait pas encore initialisee quand la
 * fabrique tourne. On les relit ensuite depuis le module mocke.
 */
jest.mock('../api/closing', () => ({
  cancelDimona: jest.fn(() => Promise.resolve()),
  deleteClocking: jest.fn(() => Promise.resolve()),
  closeClockingAt: jest.fn(() => Promise.resolve()),
  saveContractNumber: jest.fn(),
  saveNationalNumber: jest.fn(),
}));

const mockCancelDimona = cancelDimona as jest.Mock;
const mockDeleteClocking = deleteClocking as jest.Mock;
const mockCloseClockingAt = closeClockingAt as jest.Mock;

jest.mock('../api/locks', () => ({ getLockState: jest.fn(), saveLock: jest.fn() }));

jest.mock('../period-summary', () => ({ periodSummaryDetailUrl: () => null }));

const check = (code: string, subjects: ClosingSubject[]): ClosingCheck =>
  ({
    check: code,
    count: subjects.length,
    label: code,
    detail: null,
    blocking: true,
    waivable: true,
    subjects,
    waivers: [],
  } as unknown as ClosingCheck);

const show = (value: ClosingCheck, canApprove = true) =>
  render(
    <ClosingCheckModal
      check={value}
      month="2026-08"
      busy={false}
      error={null}
      canApprove={canApprove}
      onClose={jest.fn()}
      onWaive={jest.fn()}
      onRevoke={jest.fn()}
      onLocked={jest.fn()}
      onRevalidate={jest.fn()}
    />,
  );

/** La confirmation navigateur, que les deux corrections demandent avant d'agir. */
const confirmEverything = () => {
  window.confirm = jest.fn(() => true);
};

describe('ClosingCheckModal, Dimona sans prestation', () => {
  beforeEach(confirmEverything);

  afterEach(() => {
    mockCancelDimona.mockClear();
    mockDeleteClocking.mockClear();
    cleanup();
  });

  const twoForOnePerson: ClosingSubject[] = [
    { recordId: 210866, name: 'Geoffrey HENRIQUES', detail: 'Dimona du 23/08/2026 sans prestation.', dimonaId: 1 },
    { recordId: 210866, name: 'Geoffrey HENRIQUES', detail: 'Dimona du 27/08/2026 sans prestation.', dimonaId: 2 },
  ];

  it('donne un bouton d’annulation à chaque Dimona de la personne', () => {
    const { getAllByText } = show(check('dimona_without_work', twoForOnePerson));

    expect(getAllByText('Annuler la dimona')).toHaveLength(2);
  });

  it('nomme chaque Dimona plutôt que la première seule', () => {
    const { getByText } = show(check('dimona_without_work', twoForOnePerson));

    expect(getByText('Dimona du 23/08/2026 sans prestation.')).toBeTruthy();
    expect(getByText('Dimona du 27/08/2026 sans prestation.')).toBeTruthy();
  });

  it('annule la Dimona sur laquelle on a cliqué, pas une autre', async () => {
    const { getAllByText } = show(check('dimona_without_work', twoForOnePerson));

    // `act` asynchrone : l'envoi est une promesse, et l'etat qu'elle repose ensuite
    // ferait sinon un avertissement React a chaque test.
    await act(async () => {
      fireEvent.click(getAllByText('Annuler la dimona')[1]);
    });

    expect(mockCancelDimona).toHaveBeenCalledTimes(1);
    expect(mockCancelDimona).toHaveBeenCalledWith(2);
  });

  it('garde son bouton à une personne qui n’en a qu’une', () => {
    const { getAllByText } = show(
      check('dimona_without_work', [
        { recordId: 108108, name: 'Qassim EL MOUIDDENE', detail: 'Dimona du 27/08/2026 sans prestation.', dimonaId: 3 },
      ]),
    );

    expect(getAllByText('Annuler la dimona')).toHaveLength(1);
  });

  it('ne propose rien sur une ligne dérogée', () => {
    const waived = check('dimona_without_work', twoForOnePerson);

    const { queryAllByText } = show({
      ...waived,
      waivers: [{ id: 7, recordId: 210866, reason: 'vu avec le secrétariat', author: 'Lionel' }],
    } as unknown as ClosingCheck);

    expect(queryAllByText('Annuler la dimona')).toHaveLength(0);
  });
});

describe('ClosingCheckModal, chevauchement de pointages', () => {
  beforeEach(confirmEverything);

  afterEach(() => {
    mockDeleteClocking.mockClear();
    cleanup();
  });

  /** Deux chevauchements distincts pour la meme personne, deux jours differents. */
  const twoOverlaps: ClosingSubject[] = [
    {
      recordId: 42,
      name: 'Brenda MALUTA',
      detail: 'Pointage du 03/08/2026 09:00-17:00 chevauche 16:00-20:00.',
      date: '2026-08-03',
      clockingId: 11,
      clockingStart: '2026-08-03T09:00:00',
      clockingEnd: '2026-08-03T17:00:00',
      otherClockingId: 12,
      otherStart: '2026-08-03T16:00:00',
      otherEnd: '2026-08-03T20:00:00',
    },
    {
      recordId: 42,
      name: 'Brenda MALUTA',
      detail: 'Pointage du 11/08/2026 08:00-12:00 chevauche 11:00-15:00.',
      date: '2026-08-11',
      clockingId: 21,
      clockingStart: '2026-08-11T08:00:00',
      clockingEnd: '2026-08-11T12:00:00',
      otherClockingId: 22,
      otherStart: '2026-08-11T11:00:00',
      otherEnd: '2026-08-11T15:00:00',
    },
  ];

  it('propose les deux pointages de chaque chevauchement', () => {
    const { getByText } = show(check('clocking_overlap', twoOverlaps));

    ['09:00-17:00', '16:00-20:00', '08:00-12:00', '11:00-15:00'].forEach((hours) => {
      expect(getByText(`Supprimer ${hours}`)).toBeTruthy();
    });
  });

  it('supprime le pointage nommé par le bouton', async () => {
    const { getByText } = show(check('clocking_overlap', twoOverlaps));

    await act(async () => {
      fireEvent.click(getByText('Supprimer 11:00-15:00'));
    });

    expect(mockDeleteClocking).toHaveBeenCalledWith(22);
  });
});

describe('ClosingCheckModal, pointages jamais fermés', () => {
  beforeEach(confirmEverything);

  afterEach(() => {
    mockCloseClockingAt.mockClear();
    cleanup();
  });

  /**
   * Deux pointages ouverts pour la meme personne, avec deux fins planifiees
   * differentes : c'est ce qui distingue une saisie par sujet d'une saisie partagee.
   */
  const twoOpenClockings: ClosingSubject[] = [
    {
      recordId: 77,
      name: 'Mohssine BENALI',
      detail: 'Pointage ouvert le 05/08/2026 à 09:00, jamais fermé.',
      date: '2026-08-05',
      clockingId: 31,
      clockingStart: '2026-08-05T09:00:00',
      plannedStart: '2026-08-05T09:00:00',
      plannedEnd: '2026-08-05T17:00:00',
    },
    {
      recordId: 77,
      name: 'Mohssine BENALI',
      detail: 'Pointage ouvert le 19/08/2026 à 10:00, jamais fermé.',
      date: '2026-08-19',
      clockingId: 32,
      clockingStart: '2026-08-19T10:00:00',
      plannedStart: '2026-08-19T10:00:00',
      plannedEnd: '2026-08-19T14:30:00',
    },
  ];

  it('donne un formulaire de fermeture à chaque pointage ouvert', () => {
    const { getAllByText } = show(check('clocking_not_closed', twoOpenClockings));

    expect(getAllByText('Fermer le pointage')).toHaveLength(2);
  });

  it('propose à chaque pointage la fin de son propre shift', () => {
    const { baseElement } = show(check('clocking_not_closed', twoOpenClockings));
    // antd rend la popup dans un portail : les noeuds sont sous document.body,
    // pas sous le conteneur que RTL cree.
    const inputs = baseElement.querySelectorAll('input[type="time"]');

    expect([...inputs].map((input) => (input as HTMLInputElement).value)).toEqual(['17:00', '14:30']);
  });

  it('ne partage pas la saisie entre deux pointages de la même personne', () => {
    const { baseElement } = show(check('clocking_not_closed', twoOpenClockings));
    // antd rend la popup dans un portail : les noeuds sont sous document.body,
    // pas sous le conteneur que RTL cree.
    const inputs = baseElement.querySelectorAll('input[type="time"]');

    fireEvent.change(inputs[0], { target: { value: '18:45' } });

    expect((inputs[0] as HTMLInputElement).value).toBe('18:45');
    expect((inputs[1] as HTMLInputElement).value).toBe('14:30');
  });

  it('ferme le pointage de la ligne, à l’heure de cette ligne', async () => {
    const { getAllByText } = show(check('clocking_not_closed', twoOpenClockings));

    await act(async () => {
      fireEvent.click(getAllByText('Fermer le pointage')[1]);
    });

    expect(mockCloseClockingAt).toHaveBeenCalledTimes(1);
    expect(mockCloseClockingAt.mock.calls[0][0]).toBe(32);
    expect(mockCloseClockingAt.mock.calls[0][1]).toContain('14:30');
  });
});

/**
 * Cacher un bouton n'est pas une autorisation, le back refuse de toute facon.
 * Mais proposer une action qui reviendra en 403 se lit comme une panne, et la
 * popup reste par ailleurs entiere : le preparateur vient y lire et y corriger.
 */
describe('ClosingCheckModal, un preparateur', () => {
  afterEach(cleanup);

  const twoPeople: ClosingSubject[] = [
    { recordId: 210866, name: 'Geoffrey HENRIQUES', detail: 'Dimona du 23/08/2026 sans prestation.', dimonaId: 1 },
    { recordId: 108108, name: 'Qassim EL MOUIDDENE', detail: 'Dimona du 27/08/2026 sans prestation.', dimonaId: 2 },
  ];

  it('ne se voit pas proposer de déroger', () => {
    const { queryAllByText } = show(check('dimona_without_work', twoPeople), false);

    expect(queryAllByText('Déroger')).toHaveLength(0);
    expect(queryAllByText('Déroger tout le contrôle')).toHaveLength(0);
  });

  it('garde la liste et ses corrections', () => {
    const { getByText, getAllByText } = show(check('dimona_without_work', twoPeople), false);

    expect(getByText('Geoffrey HENRIQUES')).toBeTruthy();
    expect(getAllByText('Annuler la dimona')).toHaveLength(2);
  });

  it('lit à qui revient la dérogation', () => {
    const { getByText } = show(check('dimona_without_work', twoPeople), false);

    expect(
      getByText(
        'Vous préparez ce mois : les corrections sont à vous, la dérogation revient au responsable de la paie.',
      ),
    ).toBeTruthy();
  });

  it('garde la dérogation quand il transmet', () => {
    const { getAllByText } = show(check('dimona_without_work', twoPeople), true);

    expect(getAllByText('Déroger').length).toBeGreaterThan(0);
  });
});
