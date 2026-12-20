import { cleanup, render, wait } from '@testing-library/react';
import { Form } from 'antd';
import i18next from 'i18next';
import React from 'react';
import { initReactI18next } from 'react-i18next';
import fr from '../../../../../../../../public/locales/fr/translation.json';
import { fetchEasyOnlineStatus } from '@/pages/app/settings/integrations/easy-online/api';
import SocialPartners from './SocialPartners';

/*
 * A person on the EasyPay partner of an account linked to its secretariat: the shared partner
 * reads under the secretariat's name, and the worker number its nightly import writes is locked.
 */

i18next.use(initReactI18next).init({
  lng: 'fr',
  resources: { fr: { translation: fr } },
  interpolation: { escapeValue: false },
});

jest.mock('@/pages/app/settings/integrations/easy-online/api', () => ({
  fetchEasyOnlineStatus: jest.fn(),
}));

const fetchStatus = fetchEasyOnlineStatus as jest.Mock;

const PARTNERS = [
  { id: '1', name: 'Easy Online (HorecaFocus, Ceges, Salary Solution, ...)' },
  { id: '2', name: 'Securex' },
];

const renderBlock = (socialPartnerId: string) =>
  render(
    <Form initialValues={{ socialPartnerId, contractNumber: '50' }}>
      <SocialPartners socialPartners={PARTNERS as any} />
    </Form>,
  );

beforeAll(() => {
  // antd's grid reads the viewport through matchMedia, which jsdom lacks
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    // a plain function: the runner resets jest mocks between tests
    value: () => ({ matches: false, addListener: () => undefined, removeListener: () => undefined }),
  });
});

afterEach(() => {
  cleanup();
  fetchStatus.mockReset();
});

describe('SocialPartners', () => {
  it('names the secretariat and locks the partner and the worker number of a linked account', async () => {
    fetchStatus.mockResolvedValue({ state: 'active', secretariat: 'horecafocus' });
    const { container, findByText } = renderBlock('1');

    expect(await findByText('Horecafocus (Easy Online)')).toBeTruthy();
    expect(await findByText('Numéro attribué par Horecafocus, mis à jour chaque nuit.')).toBeTruthy();
    const number = container.querySelector('input#contractNumber') as HTMLInputElement;
    expect(number.disabled).toBe(true);
    expect(number.value).toBe('50');
    expect(container.querySelector('.ant-select-disabled')).not.toBeNull();
  });

  it('leaves the block as it was for an account not linked to a secretariat', async () => {
    fetchStatus.mockResolvedValue({ state: 'notInstalled', secretariat: null });
    const { container, findByText } = renderBlock('1');

    expect(await findByText('Easy Online (HorecaFocus, Ceges, Salary Solution, ...)')).toBeTruthy();
    await wait(() => expect(fetchStatus).toHaveBeenCalled());
    expect((container.querySelector('input#contractNumber') as HTMLInputElement).disabled).toBe(false);
    expect(container.querySelector('.ant-select-disabled')).toBeNull();
  });

  it('leaves a person on another partner editable, even on a linked account', async () => {
    fetchStatus.mockResolvedValue({ state: 'active', secretariat: 'horecafocus' });
    const { container } = renderBlock('2');

    await wait(() => expect(fetchStatus).toHaveBeenCalled());
    expect((container.querySelector('input#contractNumber') as HTMLInputElement).disabled).toBe(false);
  });
});
