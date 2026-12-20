import ImpersonateButton from '@/pages/app/components/ImpersonateButton';
import colors from '@/styles/colors';
import { Button, message, Modal } from 'antd';
import { FormInstance } from 'antd/lib/form';
import Axios from 'axios';
import React, { useState } from 'react';
import { useHistory, useParams } from 'react-router-dom';
import styled from 'styled-components';
import { IAdminAccountSettings } from '..';
import ModalCopyConfig from './ModalCopyConfig';
import ModalCreateDemoData from './ModalCreateDemoData';
interface Props {
  className?: string;
  form: FormInstance;
  currentSettings: Partial<IAdminAccountSettings>;
  setCurrentSettings: React.Dispatch<React.SetStateAction<any>>;
}

const Actions: React.FC<Props> = ({ className, form, currentSettings, setCurrentSettings }) => {
  const history = useHistory();
  const { accountId, departmentId } = useParams();
  const disabled = departmentId === 'new';
  const [showModalCreateDemoData, setShowModalCreateDemoData] = useState<boolean>(false);
  const [showModalCopyConfig, setShowModalCopyConfig] = useState<boolean>(false);

  const onDesactive = () => {
    Axios.delete(`${process.env.REACT_APP_API_URL}/v3/super-admin/accounts/${accountId}`)
      .then((res) => {
        message.success('Le compte a bien été désactivé');
        history.replace(`/app/super-admin/accounts/all`);
      })
      .catch((err) => {
        message.success('Une erreur est survenue lors de la désactivation du compte');
      });
  };

  const onDeactiveDepartment = () => {
    Axios.delete(`${process.env.REACT_APP_API_URL}/v3/super-admin/accounts/${accountId}`, {
      params: {
        departmentId,
      },
    })
      .then((res) => {
        message.success('Le département a bien été désactivé');
        history.replace(`/app/super-admin/accounts/all`);
      })
      .catch((err) => {
        message.success('Une erreur est survenue lors de la désactivation du département');
      });
  };

  const onWantToDeleteDemoData = () => {
    Modal.confirm({
      title: 'Suppression',
      icon: null,
      content: `Êtes-vous sûr de vouloir supprimer les données démo ?`,
      cancelText: 'Annuler',
      okText: 'Supprimer',
      okType: 'danger',
      onOk: () => {
        onDeleteDemoData();
      },
      onCancel: () => {},
    });
  };

  const onCreateDemoData = () => {
    return Axios.post(`${process.env.REACT_APP_API_URL}/v3/operations/create-demo-content`, null, {
      params: {
        departmentId,
      },
    }).then((response) => {
      setCurrentSettings({
        ...currentSettings,
        department: {
          ...currentSettings.department,
          demoContent: true,
        },
      });
    });
  };

  const onDeleteDemoData = () => {
    Axios.post(`${process.env.REACT_APP_API_URL}/v3/operations/delete-demo-content`, null, {
      params: {
        departmentId,
      },
    }).then((response) => {
      setCurrentSettings({
        ...currentSettings,
        department: {
          ...currentSettings.department,
          demoContent: false,
        },
      });
    });
  };

  return (
    <div className={`${className} card-shadow`}>
      <ImpersonateButton accountId={accountId} departmentId={departmentId} />
      <Button
        type="primary"
        style={{ backgroundColor: colors.purple, borderColor: colors.purple }}
        onClick={() => {
          window.open(`https://atlas.shyfter.co/resources/accounts/${accountId}`, '_blank');
        }}
      >
        Atlas
      </Button>
      {currentSettings?.department?.demoContent && (
        <Button disabled={disabled} type="primary" onClick={onWantToDeleteDemoData} danger>
          Supprimer données démo
        </Button>
      )}
      <Button disabled={disabled} type="primary" style={{ marginTop: 5 }} onClick={() => setShowModalCopyConfig(true)}>
        Copier la config d'un compte
      </Button>
      <Button disabled={disabled} type="primary" danger style={{ marginTop: 5 }} onClick={onDesactive}>
        Désactiver le compte
      </Button>
      <Button disabled={disabled} type="ghost" danger style={{ marginTop: 5 }} onClick={onDeactiveDepartment}>
        Désactiver le département
      </Button>
      <ModalCreateDemoData
        visible={showModalCreateDemoData}
        onClose={() => setShowModalCreateDemoData(false)}
        onCreateDemoData={onCreateDemoData}
      />
      <ModalCopyConfig
        visible={showModalCopyConfig}
        targetDepartmentId={departmentId}
        onClose={() => setShowModalCopyConfig(false)}
      />
    </div>
  );
};

export default styled(Actions)`
  button {
    &:nth-of-type(n - 2) {
      margin-bottom: 5px;
    }
  }
`;
