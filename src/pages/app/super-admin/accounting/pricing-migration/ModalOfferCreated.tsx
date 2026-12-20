import { Button, Input, message, Modal, Result, Tooltip } from 'antd';
import { CopyOutlined, EyeOutlined, UnorderedListOutlined } from '@ant-design/icons';
import React from 'react';
import { useHistory } from 'react-router-dom';

interface Props {
  visible: boolean;
  offer: { id: string; hash: string; public_url: string; expires_at: string } | null;
  onClose: () => void;
}

const ModalOfferCreated: React.FC<Props> = ({ visible, offer, onClose }) => {
  const history = useHistory();

  const handleCopy = () => {
    if (!offer) return;
    navigator.clipboard.writeText(offer.public_url).then(() => {
      message.success('Lien copié dans le presse-papiers');
    });
  };

  const handleOpen = () => {
    if (!offer) return;
    window.open(`${offer.public_url}?preview=1`, '_blank');
  };

  const handleGoToList = () => {
    onClose();
    history.push('/app/super-admin/accounting/offers');
  };

  if (!offer) return null;

  return (
    <Modal
      visible={visible}
      onCancel={onClose}
      footer={null}
      width={560}
      centered
    >
      <Result
        status="success"
        title="Offre créée"
        subTitle={`Valide jusqu'au ${offer.expires_at}. Partagez le lien ci-dessous à votre prospect.`}
        extra={
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <Input.Group compact style={{ display: 'flex' }}>
              <Input value={offer.public_url} readOnly style={{ flex: 1 }} />
              <Tooltip title="Copier le lien">
                <Button icon={<CopyOutlined />} onClick={handleCopy} />
              </Tooltip>
            </Input.Group>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
              <Button icon={<EyeOutlined />} onClick={handleOpen}>
                Voir la page d'offre
              </Button>
              <Button icon={<UnorderedListOutlined />} type="primary" onClick={handleGoToList}>
                Aller à la liste des offres
              </Button>
            </div>
          </div>
        }
      />
    </Modal>
  );
};

export default ModalOfferCreated;
