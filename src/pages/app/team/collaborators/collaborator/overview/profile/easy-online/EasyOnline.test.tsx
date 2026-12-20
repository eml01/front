import { act, cleanup, fireEvent, render, wait } from '@testing-library/react';
import i18next from 'i18next';
import React from 'react';
import { initReactI18next } from 'react-i18next';
import fr from '../../../../../../../../../public/locales/fr/translation.json';
import { fetchProfileEasyOnline, sendProfileToEasyOnline } from '@/pages/app/settings/integrations/easy-online/api';
import EasyOnline from '.';

/*
 * A person the secretariat does not have yet: sent on a click only, from a dialog that says what
 * is sent, then the worker number, or what is missing and where it is entered.
 */

i18next.use(initReactI18next).init({
  lng: 'fr',
  resources: { fr: { translation: fr } },
  interpolation: { escapeValue: false },
  react: { useSuspense: false },
});

let mockRole = 'ADMIN';

jest.mock('@/pages/app/context', () => {
  const ReactActual = jest.requireActual('react');
  return {
    __esModule: true,
    default: ReactActual.createContext({
      get state() {
        return { activeDepartment: { timezone: 'Europe/Brussels', role: mockRole } };
      },
    }),
  };
});

jest.mock('@/pages/app/settings/integrations/easy-online/api', () => ({
  ...jest.requireActual('@/pages/app/settings/integrations/easy-online/api'),
  fetchProfileEasyOnline: jest.fn(),
  sendProfileToEasyOnline: jest.fn(),
}));

const fetchProfile = fetchProfileEasyOnline as jest.Mock;
const send = sendProfileToEasyOnline as jest.Mock;

const TO_CREATE = {
  linkState: 'toCreate',
  secretariat: 'horecafocus',
  employeeNumber: null,
  lastImportAt: null,
  lastPushAt: null,
  errors: [],
  events: [],
};

beforeAll(() => {
  // antd reads the viewport through matchMedia, which jsdom lacks (a plain function: mocks are reset between tests)
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: () => ({ matches: false, addListener: () => undefined, removeListener: () => undefined }),
  });
});

beforeEach(() => {
  mockRole = 'ADMIN';
  fetchProfile.mockResolvedValue(TO_CREATE);
});

afterEach(() => {
  cleanup();
  fetchProfile.mockReset();
  send.mockReset();
});

const openDialog = async (view: ReturnType<typeof render>) => {
  fireEvent.click(await view.findByText('Envoyer vers Horecafocus'));
  expect(await view.findByText(/avec le numéro de travailleur 348562/)).toBeTruthy();
};

describe('EasyOnline profile tab', () => {
  it('sends the person on a click only and shows the worker number', async () => {
    send.mockResolvedValue({ secretariat: 'Horecafocus', employeeNumber: '348562' });
    const view = render(<EasyOnline user={{ recordId: '348562' } as any} />);

    await openDialog(view);
    expect(send).not.toHaveBeenCalled();
    await act(async () => {
      fireEvent.click(view.getByText('Envoyer'));
    });

    expect(
      await view.findByText('Horecafocus a créé ce collaborateur avec le numéro de travailleur 348562.'),
    ).toBeTruthy();
    expect(send).toHaveBeenCalledTimes(1);
  });

  it('lists what is missing and where to complete it', async () => {
    send.mockRejectedValue({
      status: 422,
      response: { errors: { nationalityCountryCode: ['missing'], street: ['too_long'] } },
    });
    const onOpenProfileData = jest.fn();
    const view = render(<EasyOnline user={{ recordId: '348562' } as any} onOpenProfileData={onOpenProfileData} />);

    await openDialog(view);
    await act(async () => {
      fireEvent.click(view.getByText('Envoyer'));
    });

    expect(await view.findByText(/Il manque des données/)).toBeTruthy();
    expect(view.getByText('Nationalité : manquant — à compléter dans Données de profil')).toBeTruthy();
    expect(
      view.getByText('Rue : trop long pour le secrétariat — à compléter dans Données de profil, Adresse'),
    ).toBeTruthy();
    fireEvent.click(view.getByText('Ouvrir les données de profil'));
    expect(onOpenProfileData).toHaveBeenCalled();
  });

  it('offers no sending to a planner', async () => {
    mockRole = 'PLANNING';
    const view = render(<EasyOnline user={{ recordId: '348562' } as any} />);

    expect(await view.findByText('À créer par le secrétariat')).toBeTruthy();
    await wait(() => expect(fetchProfile).toHaveBeenCalled());
    expect(view.queryByText('Envoyer vers Horecafocus')).toBeNull();
  });
});
