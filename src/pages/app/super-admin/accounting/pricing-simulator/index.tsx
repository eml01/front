import ModalSwitchToNewPricing from '@/pages/app/super-admin/accounting/pricing-migration/ModalSwitchToNewPricing';
import React, { useState } from 'react';
import { useHistory } from 'react-router-dom';

const AppSuperAdminPricingSimulatorPage: React.FC = () => {
  const [visible, setVisible] = useState(true);
  const history = useHistory();

  const handleClose = () => {
    setVisible(false);
    history.goBack();
  };

  return (
    <ModalSwitchToNewPricing
      visible={visible}
      onClose={handleClose}
      onSuccess={handleClose}
      accountId="new"
      accountName="Simulation"
      setupMode
      simulatorMode
    />
  );
};

export default AppSuperAdminPricingSimulatorPage;
