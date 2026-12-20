import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { Modal } from 'antd';
import i18next from 'i18next';
import React from 'react';
import { initReactI18next } from 'react-i18next';
import frV4 from '../../../../../public/locales/fr/v4.json';
import apiV3 from '@/api/v3';
import { ExportHistory, ExportRun, getExportHistory, sendExportToPartner } from '../api/export';
import ExportScreen from './ExportScreen';

/*
 * Securex et Liantis attendent un envoi explicite : generer ne fait que preparer les
 * fichiers. L'ancien ecran "Export des fiches de prestations" avait le bouton
 * "Envoyer a Securex", le nouvel onglet Paie l'avait perdu (BUG-4998, SRL ERSTA).
 */

i18next.use(initReactI18next).init({
  lng: 'fr',
  resources: { fr: { translation: frV4 } },
  interpolation: { escapeValue: false },
});

jest.mock('@/pages/app/context', () => {
  const ReactActual = jest.requireActual('react');

  return {
    __esModule: true,
    default: ReactActual.createContext({
      state: { activeDepartmentId: '7155', activeDepartment: { timezone: 'Europe/Brussels', company: 'SRL ERSTA' } },
    }),
  };
});

jest.mock('react-router-dom', () => ({
  useHistory: () => ({ push: jest.fn(), replace: jest.fn() }),
  useLocation: () => ({ pathname: '/app/payroll/export', search: '' }),
}));

jest.mock('@/lib/reportDownload', () => ({ openReportDownload: jest.fn() }));
jest.mock('../components/ExportLaunchModal', () => () => null);
jest.mock('@/api/v3', () => ({ __esModule: true, default: jest.fn(() => Promise.resolve({ response: {} })) }));

jest.mock('../api/export', () => ({
  ...jest.requireActual('../api/export'),
  getExportHistory: jest.fn(),
  getExportContent: jest.fn(() => Promise.resolve({ timesheetId: '0', people: null })),
  sendExportToPartner: jest.fn(),
}));

const mockGetExportHistory = getExportHistory as jest.Mock;
const mockSendExportToPartner = sendExportToPartner as jest.Mock;

const URL_SEPTEMBER = 'https://staging-v3-api.shyfter.co/api/v3/department/hr/export/3103';

const run = (id: string, period: string, extra: Partial<ExportRun>): ExportRun =>
  ({
    id,
    period,
    createdAt: `${period.slice(0, 4)}-${period.slice(4)}-28T10:00:00+02:00`,
    sendingDate: null,
    start: `${period.slice(0, 4)}-${period.slice(4)}-01T00:00:00+02:00`,
    end: `${period.slice(0, 4)}-${period.slice(4)}-28T23:59:59+02:00`,
    createdBy: { recordId: '1', displayName: 'Arnaud' },
    files: [],
    batch: null,
    export: null,
    latestExport: null,
    children: [],
    ...extra,
  } as ExportRun);

const history: ExportHistory = {
  down: false,
  exports: [
    // Genere, jamais envoye : le bouton doit etre la.
    run('53459', '202609', {
      export: { exported: false, partner: 'Securex', url: URL_SEPTEMBER },
      latestExport: { sentAt: null, successful: null, exportedAt: null },
      children: [run('53268', '202609', { createdAt: '2026-09-27T10:00:00+02:00' })],
    }),
    // Transmis sans erreur : plus rien a envoyer.
    run('51579', '202608', {
      export: { exported: true, partner: 'Securex', url: 'https://x/api/v3/department/hr/export/2852' },
      latestExport: { sentAt: '2026-08-31 03:41:24', successful: true, exportedAt: '2026-08-31 03:41:25' },
    }),
    // L'envoi a echoue : il doit pouvoir se relancer.
    run('50181', '202607', {
      export: { exported: true, partner: 'Securex', url: 'https://x/api/v3/department/hr/export/2683' },
      latestExport: { sentAt: '2026-07-31 01:16:19', successful: false, exportedAt: '2026-07-31 01:16:20' },
    }),
    // Partenaire a fichiers (Acerta, SD Worx) : le back ne decrit aucun envoi.
    run('40000', '202606', {}),
  ],
};

const sendButtons = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('button')).filter((button) => button.textContent === 'Envoyer à Securex');

const show = async () => {
  const utils = render(<ExportScreen />);

  await act(async () => {
    await Promise.resolve();
  });

  return utils;
};

beforeEach(() => {
  mockGetExportHistory.mockResolvedValue(history);
  mockSendExportToPartner.mockReset();
});

afterEach(cleanup);

describe('ExportScreen, envoi au secretariat social', () => {
  it("propose l'envoi sur le mois non transmis et sur l'envoi en echec, pas ailleurs", async () => {
    const { container } = await show();

    expect(sendButtons(container)).toHaveLength(2);
  });

  it("envoie l'export du mois, puis remplace le bouton pour ne pas envoyer deux fois", async () => {
    mockSendExportToPartner.mockResolvedValue(undefined);
    const { container, getByText } = await show();

    await act(async () => {
      fireEvent.click(sendButtons(container)[0]);
    });

    expect(mockSendExportToPartner).toHaveBeenCalledWith(URL_SEPTEMBER, false);
    expect(getByText('Envoi lancé')).toBeTruthy();
    expect(sendButtons(container)).toHaveLength(1);
  });

  it('demande confirmation quand le mois est deja transmis, et force sur accord', async () => {
    const confirm = jest.spyOn(Modal, 'confirm').mockImplementation(() => ({ destroy: jest.fn(), update: jest.fn() }));
    mockSendExportToPartner.mockRejectedValueOnce({
      status: 422,
      response: { errors: { export: ['You have already exported your time registrations for this month.'] } },
    });
    mockSendExportToPartner.mockResolvedValueOnce(undefined);
    const { container } = await show();

    await act(async () => {
      fireEvent.click(sendButtons(container)[0]);
    });

    expect(confirm).toHaveBeenCalledTimes(1);
    const options = confirm.mock.calls[0][0];
    expect(options.title).toBe('You have already exported your time registrations for this month.');

    await act(async () => {
      options.onOk?.();
    });

    expect(mockSendExportToPartner).toHaveBeenLastCalledWith(URL_SEPTEMBER, true);
    confirm.mockRestore();
  });
});

describe('sendExportToPartner', () => {
  it("poste sur le chemin V3 de l'export, quel que soit l'hote ecrit par le back", async () => {
    const { sendExportToPartner: actualSend } = jest.requireActual('../api/export');

    await actualSend(URL_SEPTEMBER, true);

    expect(apiV3).toHaveBeenCalledWith('v3/department/hr/export/3103', {
      method: 'POST',
      body: JSON.stringify({ force: true }),
    });
  });
});
