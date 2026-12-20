import { Button, Modal } from 'antd';
import React, { useState } from 'react';
import ReactDOM from 'react-dom';
import { useTranslation } from 'react-i18next';

export type RandstadPublishedShiftEditChoice = 'keep' | 'delete' | 'cancel';

export type InterimProvider = 'randstad' | 'tempoteam' | null;

const PROVIDER_NAMES: Record<'randstad' | 'tempoteam', string> = {
  randstad: 'Randstad',
  tempoteam: 'Tempo Team',
};

interface Props {
  provider: InterimProvider;
  onChoice: (choice: RandstadPublishedShiftEditChoice) => void;
  afterClose: () => void;
}

const ModalRandstadPublishedShiftEdit: React.FC<Props> = ({ provider, onChoice, afterClose }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const [visible, setVisible] = useState(true);
  const providerName = PROVIDER_NAMES[provider ?? 'randstad'];

  const choose = (choice: RandstadPublishedShiftEditChoice) => {
    setVisible(false);
    onChoice(choice);
  };

  return (
    <Modal
      visible={visible}
      title={t('interim.keep-published-modal.title', { provider: providerName })}
      maskClosable={false}
      destroyOnClose={true}
      onCancel={() => choose('cancel')}
      afterClose={afterClose}
      footer={[
        <Button key="keep" type="primary" onClick={() => choose('keep')}>
          {t('interim.keep-published-modal.keep')}
        </Button>,
        <Button key="delete" danger onClick={() => choose('delete')}>
          {t('interim.keep-published-modal.delete')}
        </Button>,
        <Button key="cancel" onClick={() => choose('cancel')}>
          {t('GLOBAL.CANCEL')}
        </Button>,
      ]}
    >
      <p>{t('interim.keep-published-modal.body', { provider: providerName })}</p>
    </Modal>
  );
};

/**
 * Asks the planner what an edit to a published Randstad shift should do. It renders into
 * its own React root so any save handler can `await` it. `Modal.confirm` is not usable
 * here: antd 4 hard-codes its footer to one cancel and one OK button, and its `onCancel`
 * also fires for Escape and the close cross, so a third action has nowhere to go.
 */
export const confirmRandstadPublishedShiftEdit = (
  provider: InterimProvider,
): Promise<RandstadPublishedShiftEditChoice> =>
  new Promise((resolve) => {
    const container = document.createElement('div');
    ReactDOM.render(
      <ModalRandstadPublishedShiftEdit
        provider={provider}
        onChoice={resolve}
        afterClose={() => ReactDOM.unmountComponentAtNode(container)}
      />,
      container,
    );
  });

export default ModalRandstadPublishedShiftEdit;
