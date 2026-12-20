import ModalSwitchToNewPricing from '@/pages/app/super-admin/accounting/pricing-migration/ModalSwitchToNewPricing';
import React from 'react';

interface Props {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
  accountId: string;
  accountName: string;
  departmentId?: string;
  initialBillingPeriod?: 'monthly' | 'yearly' | null;
  /** When accountId === 'new', call this with the pricing payload instead of submitting to API (payload will be sent with create-account). */
  onSavePricingForNewAccount?: (payload: any) => void;
  /** Seed the pricing state from this offer (prefill from accepted offer) without switching to the offer-edit submit flow. */
  seedFromOfferId?: string | null;
}

/**
 * Setup pricing modal for the super-admin account page.
 * Same UI as ModalSwitchToNewPricing but without "Ancien prix" column and without invoice list.
 * Submits to submit-pricing (pending approval via Slack) instead of switch-to-new-pricing.
 */
const ModalSetupPricing: React.FC<Props> = ({ onSavePricingForNewAccount, seedFromOfferId, ...rest }) => {
  return (
    <ModalSwitchToNewPricing
      {...rest}
      setupMode
      onSaveForNewAccount={onSavePricingForNewAccount}
      seedFromOfferId={seedFromOfferId}
    />
  );
};

export default ModalSetupPricing;
