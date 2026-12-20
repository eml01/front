import { Modal, Switch } from 'antd';
import React, { useEffect } from 'react';

interface Props {
  visible: boolean;
  forceInvalidVat: boolean;
  setValid: React.Dispatch<React.SetStateAction<boolean>>;
  setFormatValid: React.Dispatch<React.SetStateAction<boolean>>;
  setVisible: React.Dispatch<React.SetStateAction<boolean>>;
  setForceInvalidVat: React.Dispatch<React.SetStateAction<boolean>>;
}

const ModalInvalidVatConsent: React.FC<Props> = ({
  visible,
  forceInvalidVat,
  setValid,
  setFormatValid,
  setVisible,
  setForceInvalidVat,
}) => {
  useEffect(() => {
    if (!visible) return;
    setForceInvalidVat(false);
  }, [visible]);

  const onCancel = () => {
    setValid(false);
    setFormatValid(false);
    setVisible(false);
  };
  return (
    <Modal
      visible={visible}
      onCancel={onCancel}
      title="Numéro de TVA invalide"
      className="modal-danger"
      maskClosable={false}
      onOk={() => {
        setValid(false);
        setFormatValid(false);
        setVisible(false);
      }}
    >
      <div>
        <p>
          Attention, le numéro de TVA est invalide. Si vous continuez, vous prenez la responsabilité sur la validité du
          numéro de TVA.
        </p>
        <p>
          EUROPE :{' '}
          <a
            target="_blank"
            href="https://ec.europa.eu/taxation_customs/vies/#/vat-validation"
            style={{ textDecoration: 'underline' }}
          >
            Vérifier
          </a>
        </p>
        <p>
          BELGIQUE :{' '}
          <a
            target="_blank"
            href={`https://kbopub.economie.fgov.be/kbopub/zoeknaamfonetischform.html?searchWord=${name}&_oudeBenaming=on&pstcdeNPRP=&postgemeente1=&ondNP=true&_ondNP=on&ondRP=true&_ondRP=on&rechtsvormFonetic=070&vest=true&_vest=on&filterEnkelActieve=true&_filterEnkelActieve=on&actionNPRP=Rechercher`}
            style={{ textDecoration: 'underline' }}
          >
            Vérifier
          </a>
        </p>
        <p>
          FRANCE :{' '}
          <a
            target="_blank"
            href={`https://www.pappers.fr/recherche?q=${name}`}
            style={{ textDecoration: 'underline' }}
          >
            Vérifier
          </a>
        </p>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span>Je confirme et prends la responsabilité sur la validité du numéro de TVA.</span>
          <Switch checked={forceInvalidVat} onChange={(checked) => setForceInvalidVat(checked)} />
        </div>
      </div>
    </Modal>
  );
};

export default ModalInvalidVatConsent;
