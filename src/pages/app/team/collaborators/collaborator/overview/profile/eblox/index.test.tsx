import { act, cleanup, fireEvent, render, wait } from '@testing-library/react';
import i18next from 'i18next';
import React from 'react';
import { initReactI18next } from 'react-i18next';
import { IUser } from '@/types/user.model';
import frTranslation from '../../../../../../../../../public/locales/fr/translation.json';
import frV4 from '../../../../../../../../../public/locales/fr/v4.json';
import { V4ProfileEblox } from '../types/profile.types';
import Eblox from './index';

/* The real French labels: a missing key fails the test too. */
i18next.use(initReactI18next).init({
  lng: 'fr',
  resources: { fr: { translation: frTranslation, v4: frV4 } },
  fallbackNS: ['v4'],
  interpolation: { escapeValue: false },
});

const mockUpdate = jest.fn();
let mockEblox: V4ProfileEblox | null = null;

jest.mock('../hooks', () => ({
  useProfileEblox: () => ({ eblox: mockEblox, loadingEblox: false }),
  useUpdateProfileEblox: () => ({ updateProfileEblox: mockUpdate, isLoading: false }),
}));

jest.mock('react-router-dom', () => ({ useHistory: () => ({ push: jest.fn() }) }));

// The app's helpers load the app's own translations: only the error handler is needed here.
jest.mock('@/utils', () => ({ handleError: jest.fn() }));

const eblox = (patch: Partial<V4ProfileEblox> = {}): V4ProfileEblox => ({
  seniorityDate: '2024-03-01',
  branchNumber: null,
  parttime: false,
  commuteKmPrivate: 5,
  commuteKmPublic: null,
  function: 'CK',
  educationLevel: '2',
  export: { exportable: true, missingRequirements: [] },
  meta: { branches: [] },
  ...patch,
});

const renderTab = (value: V4ProfileEblox) => {
  mockEblox = value;

  return render(<Eblox user={{ recordId: '7' } as IUser} canOpenHr canOpenSettings onOpenSubTab={jest.fn()} />);
};

const input = (id: string) => document.getElementById(id) as HTMLInputElement;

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
  cleanup();
  mockUpdate.mockReset();
});

describe('eBlox tab', () => {
  it('shows the eBlox fields from the api', async () => {
    const { findByText, getByText } = renderTab(eblox());

    expect(await findByText("Prêt pour l'export vers eBlox.")).toBeTruthy();
    expect(input('parttime').getAttribute('aria-checked')).toBe('false');
    expect(input('commuteKmPrivate').value).toBe('5');
    expect(input('commuteKmPublic').value).toBe('');
    expect(input('function').value).toBe('CK');
    expect(getByText('Secondaire')).toBeTruthy();
  });

  it('sends only the changed fields, empty ones as null', async () => {
    const { findByText } = renderTab(eblox());

    fireEvent.click(input('parttime'));
    fireEvent.change(input('commuteKmPrivate'), { target: { value: '' } });
    fireEvent.change(input('commuteKmPublic'), { target: { value: '0' } });
    fireEvent.change(input('function'), { target: { value: ' AB1 ' } });
    fireEvent.mouseDown(input('educationLevel'));
    fireEvent.click(await findByText('Master'));

    await act(async () => {
      fireEvent.click(await findByText('Sauvegarder'));
    });

    await wait(() => expect(mockUpdate).toHaveBeenCalledTimes(1));
    expect(mockUpdate.mock.calls[0][0]).toEqual({
      parttime: true,
      commuteKmPrivate: null,
      commuteKmPublic: 0,
      function: 'AB1',
      educationLevel: '4',
    });
  });

  it('labels the new requirements', async () => {
    const { findByText, getByText } = renderTab(
      eblox({
        export: {
          exportable: false,
          missingRequirements: ['settings.employmentContract', 'settings.departureReason', 'restaurantLanguage'],
        },
      }),
    );

    expect(await findByText('Statut (flexi ou étudiant)')).toBeTruthy();
    expect(getByText('Motifs de sortie (flexi ou étudiant)')).toBeTruthy();
    expect(getByText('Langue du département (néerlandais ou français)')).toBeTruthy();
    expect(getByText('Support Shyfter')).toBeTruthy();
  });
});
