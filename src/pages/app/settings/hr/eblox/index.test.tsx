import { act, cleanup, fireEvent, render, wait } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Modal } from 'antd';
import i18next from 'i18next';
import React from 'react';
import { initReactI18next } from 'react-i18next';
import api from '@/api';
import { handleError } from '@/utils';
import frTranslation from '../../../../../../public/locales/fr/translation.json';
import frV4 from '../../../../../../public/locales/fr/v4.json';
import { EbloxContractDefaults, V4EbloxSettings } from './types';
import HrEblox from './index';

/* The real French labels: a missing key fails the test too. */
i18next.use(initReactI18next).init({
  lng: 'fr',
  resources: { fr: { translation: frTranslation, v4: frV4 } },
  fallbackNS: ['v4'],
  interpolation: { escapeValue: false },
});

jest.mock('@/hooks/use-app-state', () => ({
  useAppState: () => ({ activeDepartmentId: '1' }),
}));

jest.mock('@/api', () => ({ __esModule: true, default: jest.fn() }));

// The app's helpers load the app's own translations: only the error handler is needed here.
jest.mock('@/utils', () => ({ handleError: jest.fn() }));

const mockApi = api as jest.Mock;

const defaults: EbloxContractDefaults = {
  contractType: null,
  taxRegime: null,
  taxReductionReason: null,
  socialSecurityRegime: null,
  socialSecurityReductionReason: null,
  workSchemeCode: null,
  workScheduleNumber: null,
  employmentContract: null,
  departureReason: null,
  departureReasonUnderTwoMonths: null,
  groupNumber: null,
  groupNumberUnder18: null,
  salaryLevel: null,
  jointCommittee302Category: null,
  quickCategory: null,
  employmentEndReason: null,
  agreementType: null,
  companyFunctionNumber: null,
};

const settings = (patch: Partial<V4EbloxSettings>): V4EbloxSettings => ({
  company: null,
  departments: [],
  flexi: defaults,
  student: defaults,
  meta: {
    contractTypes: [],
    taxRegimes: [],
    taxReductionReasons: [],
    socialSecurityRegimes: [],
    socialSecurityReductionReasons: [],
    workSchemeCodes: [],
    departureReasons: [],
    employmentContracts: [],
  },
  ...patch,
});

const mockApiWith = (value: V4EbloxSettings, send: () => Promise<unknown>) =>
  mockApi.mockImplementation((endpoint: string, options?: { method?: string }) =>
    options?.method === 'POST' ? send() : Promise.resolve({ response: { data: value } }),
  );

const renderPage = () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, cacheTime: 0 } },
    // The refused send is expected: keep it out of the test output.
    logger: { log: console.log, warn: console.warn, error: () => undefined },
  });

  return render(
    <QueryClientProvider client={client}>
      <HrEblox />
    </QueryClientProvider>,
  );
};

const postCalls = () => mockApi.mock.calls.filter(([, options]) => options?.method === 'POST');

beforeAll(() => {
  // antd reads the media queries.
  window.matchMedia =
    window.matchMedia ||
    (((() => ({
      matches: false,
      addListener: jest.fn(),
      removeListener: jest.fn(),
    })) as unknown) as typeof window.matchMedia);
});

afterEach(() => {
  Modal.destroyAll();
  cleanup();
  mockApi.mockReset();
});

const sendAndConfirm = async (findAllByText: ReturnType<typeof renderPage>['findAllByText']) => {
  const [button] = await findAllByText('Envoyer les contrats');
  fireEvent.click(button);

  await wait(() => expect(document.querySelector('.ant-modal-confirm')).toBeTruthy());
  const ok = document.querySelector('.ant-modal-confirm .ant-btn-primary') as HTMLElement;

  await act(async () => {
    fireEvent.click(ok);
  });
};

describe('eBlox contracts sending', () => {
  it.each([
    ['missing', settings({})],
    ['off', settings({ contractExportEnabled: false })],
  ])('hides the card when sending is %s', async (_label, value) => {
    mockApiWith(value, jest.fn());
    const { findByText, queryByText } = renderPage();

    expect(await findByText('Départements')).toBeTruthy();
    expect(queryByText('Envoyer les contrats à eBlox')).toBeNull();
  });

  it('sends once after the confirmation', async () => {
    const send = jest.fn(() => Promise.resolve({ response: { data: { from: '2026-11-01', until: '2026-11-24' } } }));
    mockApiWith(settings({ contractExportEnabled: true }), send);
    const { findByText, findAllByText } = renderPage();

    expect(await findByText('Envoyer les contrats à eBlox')).toBeTruthy();
    await sendAndConfirm(findAllByText);

    await wait(() => expect(send).toHaveBeenCalledTimes(1));
    expect(postCalls().map(([endpoint]) => endpoint)).toEqual(['settings/eblox/contracts']);
  });

  it('says sending is not enabled on a 403', async () => {
    const forbidden = Object.assign(new Error('HTTP error! status: 403'), { status: 403 });
    mockApiWith(settings({ contractExportEnabled: true }), () => Promise.reject(forbidden));
    const { findAllByText } = renderPage();

    await sendAndConfirm(findAllByText);

    await wait(() =>
      expect(document.body.textContent).toContain(
        "L'envoi des contrats à eBlox n'est pas activé pour ce compte. Contactez le support Shyfter.",
      ),
    );
    expect(handleError).not.toHaveBeenCalled();
  });
});

describe('eBlox contract defaults', () => {
  it('lists the statute defaults set by support, with their labels', async () => {
    mockApiWith(
      settings({
        student: {
          ...defaults,
          employmentContract: '11',
          departureReason: '31',
          departureReasonUnderTwoMonths: '32',
          groupNumber: '93',
          groupNumberUnder18: '94',
          salaryLevel: 'CAT 1',
          jointCommittee302Category: '01',
          quickCategory: '54',
          employmentEndReason: '19',
          agreementType: '3',
          companyFunctionNumber: '17',
        },
        meta: {
          ...settings({}).meta,
          employmentContracts: [{ id: '11', label: 'Étudiant' }],
          departureReasons: [
            { id: '31', label: 'Fin de contrat' },
            { id: '32', label: 'Fin de contrat étudiant' },
          ],
        },
      }),
      jest.fn(),
    );
    const { findByText, queryByText } = renderPage();

    expect(await findByText('Valeurs par défaut des contrats étudiant')).toBeTruthy();
    expect(queryByText('Valeurs par défaut des contrats flexi')).toBeNull();

    const rows = Array.from(document.querySelectorAll('.row')).map((row) => [
      row.querySelector('dt')?.textContent,
      row.querySelector('dd')?.textContent,
    ]);
    expect(rows).toEqual([
      ['Statut', 'Étudiant (11)'],
      ['Motif de sortie (2 mois ou plus)', 'Fin de contrat (31)'],
      ['Motif de sortie (moins de 2 mois)', 'Fin de contrat étudiant (32)'],
      ['Numéro de groupe', '93'],
      ['Numéro de groupe (moins de 18 ans)', '94'],
      ['Niveau salarial', 'CAT 1'],
      ['Catégorie CP 302', '01'],
      ['Catégorie Quick', '54'],
      ["Motif de fin d'emploi", '19'],
      ['Type de convention', '3'],
      ["Numéro de fonction de l'entreprise", '17'],
    ]);
  });
});
