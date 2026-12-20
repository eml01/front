import { cleanup, fireEvent, render, wait } from '@testing-library/react';
import i18next from 'i18next';
import React from 'react';
import { initReactI18next } from 'react-i18next';
import frTranslation from '../../../../../../../../../public/locales/fr/translation.json';
import frV4 from '../../../../../../../../../public/locales/fr/v4.json';
import { IUser } from '@/types/user.model';
import { V4AcertaProfileUpdatePayload, V4GetProfileResponse } from '../types/profile.types';
import AcertaFields from './acerta-fields';
import Acerta from './index';

i18next.use(initReactI18next).init({
  lng: 'fr',
  resources: { fr: { translation: frTranslation, v4: frV4 } },
  fallbackNS: ['v4'],
  interpolation: { escapeValue: false },
});

const mockUpdate = jest.fn();

jest.mock('antd/es/form/Form', () => ({ useForm: jest.requireActual('antd').Form.useForm }));

jest.mock('../hooks', () => ({
  useUpdateAcertaProfile: (_: string, onSuccess?: () => void) => ({
    updateAcertaProfile: (payload: V4AcertaProfileUpdatePayload) => {
      mockUpdate(payload);
      onSuccess?.();
    },
    isLoading: false,
  }),
}));

jest.mock('../hooks/use-profile', () => ({
  useProfile: () => ({ profile: mockProfile, loadingProfile: false }),
}));

jest.mock('../components/family-situations', () => () =>
  jest.requireActual('react').createElement('div', null, 'family-situations'),
);
jest.mock('../components/addresses', () => () => jest.requireActual('react').createElement('div', null, 'addresses'));

const profile = ({
  data: {
    employmentEmployeeType: null,
    workPermit: null,
    workPermitValidUntil: null,
    businessUnitDefault: null,
    jointCommitteeDefault: null,
    familySituations: [],
    addresses: [],
  },
  meta: {
    employeeTypes: [
      { id: 'BLUE_COLLAR', label: 'ouvrier' },
      { id: 'STUDENT_BLUE_COLLAR', label: 'étudiant ouvrier' },
    ],
    jointCommittees: [],
  },
  flags: { acertaDayContracts: false },
} as unknown) as V4GetProfileResponse;

const mockProfile = profile;

const renderFields = () => render(<AcertaFields profile={profile} userRecordId="7" />);

const saveBar = (getByText: (text: string) => HTMLElement) =>
  getByText('Sauvegarder').closest('.ant-form-item') as HTMLElement;

const input = (id: string) => document.getElementById(id) as HTMLInputElement;

beforeAll(() => {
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

describe('Acerta profile fields', () => {
  it('shows the save bar once the employee type is picked and saves it', async () => {
    const { getByText, getAllByText } = renderFields();

    expect(saveBar(getByText).classList.contains('active')).toBe(false);

    fireEvent.mouseDown(document.querySelector('.ant-select-selector') as HTMLElement);
    fireEvent.click(getAllByText('étudiant ouvrier').slice(-1)[0]);

    await wait(() => expect(saveBar(getByText).classList.contains('active')).toBe(true));

    fireEvent.click(getByText('Sauvegarder'));

    await wait(() =>
      expect(mockUpdate).toHaveBeenCalledWith(
        expect.objectContaining({ employmentEmployeeType: 'STUDENT_BLUE_COLLAR', workPermitValidUntil: undefined }),
      ),
    );
    await wait(() => expect(saveBar(getByText).classList.contains('active')).toBe(false));
  });

  it('puts the profile values back and hides the save bar on cancel', async () => {
    const { getByText } = renderFields();

    fireEvent.change(input('businessUnitDefault'), { target: { value: 'BU-1' } });
    await wait(() => expect(saveBar(getByText).classList.contains('active')).toBe(true));

    fireEvent.click(getByText('Annuler'));

    await wait(() => expect(saveBar(getByText).classList.contains('active')).toBe(false));
    expect(input('businessUnitDefault').value).toBe('');
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it('keeps the profile fields form out of the family situations and addresses form', () => {
    const { getByText } = render(<Acerta user={{ recordId: '7' } as IUser} />);

    expect(document.querySelector('form form')).toBeNull();
    expect(getByText('Sauvegarder').closest('form')?.contains(input('employmentEmployeeType'))).toBe(true);
    expect(getByText('family-situations').closest('form')?.contains(input('employmentEmployeeType'))).toBe(false);
  });
});
