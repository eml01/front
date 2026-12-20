import { act, cleanup, fireEvent, render } from '@testing-library/react';
import i18next from 'i18next';
import React from 'react';
import { initReactI18next } from 'react-i18next';
import frRecruitment from '../../../../../../public/locales/fr/recruitment.json';
import frTranslation from '../../../../../../public/locales/fr/translation.json';
import { fetchBillingPlans, requestRecruitmentUpgrade } from '@/pages/app/settings/integrations/api';
import RecruitmentUpsell from './RecruitmentUpsell';

/*
 * The real French files: a missing key would render as the key itself and the
 * assertions below would not find the wording.
 */
i18next.use(initReactI18next).init({
  lng: 'fr',
  ns: ['translation', 'recruitment'],
  resources: { fr: { translation: frTranslation, recruitment: frRecruitment } },
  interpolation: { escapeValue: false },
});

let mockAppState: Record<string, unknown> = {};

jest.mock('@/hooks/use-app-state', () => ({
  useAppState: () => mockAppState,
}));

jest.mock('@/lib/posthog', () => ({ track: jest.fn() }));

jest.mock('@/utils', () => ({ handleError: jest.fn() }));

// CRA resets mock implementations before each test: the value is set in the test.
jest.mock('@/pages/app/settings/integrations/api', () => ({
  fetchBillingPlans: jest.fn(),
  requestRecruitmentUpgrade: jest.fn(),
}));

const flush = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

// The plan picker has its own screen; here it only has to be asked to open.
jest.mock('@/pages/app/settings/components/ModalUpgradePlan', () => ({
  __esModule: true,
  default: function ModalUpgradePlan({ visible, noticeMessage }: { visible: boolean; noticeMessage?: string }) {
    return visible ? <div>plans-open {noticeMessage}</div> : null;
  },
}));

const renderAs = (role: string, newPricing: boolean, salesManagerEmail: string | null = null) => {
  mockAppState = {
    activeDepartment: { role },
    activeDepartmentId: '42',
    featuresContext: { newPricing, packs: [], features: [], salesManagerEmail },
  };
  return render(<RecruitmentUpsell />);
};

describe('RecruitmentUpsell', () => {
  afterEach(cleanup);

  it('lets an administrator on the new pricing open the plan picker', async () => {
    (fetchBillingPlans as jest.Mock).mockResolvedValue({
      packs: [],
      features: [],
      currentPricing: { onNewPricing: true, currentPackId: 3, currentPackName: 'standard' },
    });
    const { getByText, queryByText } = renderAs('ADMIN', true);

    expect(getByText('Recrutez sans quitter Shyfter')).toBeTruthy();
    expect(queryByText('Je veux activer le recrutement')).toBeNull();

    await act(async () => {
      fireEvent.click(getByText('Passer au pack Pro'));
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(fetchBillingPlans).toHaveBeenCalledWith('42');
    expect(getByText(/plans-open/).textContent).toContain('Recrutement');
  });

  it('tells the sales team when an administrator on the old pricing asks', async () => {
    (requestRecruitmentUpgrade as jest.Mock).mockResolvedValue(undefined);
    const { getByText, queryByText } = renderAs('ADMIN', false, 'jane@shyfter.co');

    expect(queryByText('Passer au pack Pro')).toBeNull();

    fireEvent.click(getByText('Je veux activer le recrutement'));
    await flush();

    expect(requestRecruitmentUpgrade).toHaveBeenCalledWith('42');
    expect(getByText(/Notre équipe commerciale a reçu votre demande/)).toBeTruthy();
    expect(queryByText('Je veux activer le recrutement')).toBeNull();
  });

  describe('when the request fails', () => {
    const realLocation = window.location;

    beforeEach(() => {
      (requestRecruitmentUpgrade as jest.Mock).mockRejectedValue(new Error('down'));
      Object.defineProperty(window, 'location', { configurable: true, writable: true, value: { href: '' } });
    });

    afterEach(() => {
      Object.defineProperty(window, 'location', { configurable: true, writable: true, value: realLocation });
    });

    it('opens a mail to the sales manager', async () => {
      const { getByText } = renderAs('ADMIN', false, 'jane@shyfter.co');

      fireEvent.click(getByText('Je veux activer le recrutement'));
      await flush();

      expect(window.location.href).toBe('mailto:jane@shyfter.co');
    });

    it('falls back to the sales address when the account has no sales manager', async () => {
      const { getByText } = renderAs('ADMIN', false);

      fireEvent.click(getByText('Je veux activer le recrutement'));
      await flush();

      expect(window.location.href).toBe('mailto:sales@shyfter.co');
    });
  });

  it('tells anyone else to ask an administrator', () => {
    const { getByText, queryByText } = renderAs('PLANNING', true);

    expect(getByText('Demandez à un administrateur de votre compte de passer au pack Pro.')).toBeTruthy();
    expect(queryByText('Passer au pack Pro')).toBeNull();
    expect(queryByText('Je veux activer le recrutement')).toBeNull();
  });
});
