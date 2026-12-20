import React, { useState } from 'react';
import colors from '@/styles/colors';
import styled from 'styled-components';
import DpaeDetailSections from './DpaeDetailSections';
import DrawerCreateDpaeManual from './DrawerCreateDpaeManual';
import { handleError } from '@/utils';
import { useTranslation } from 'react-i18next';
import { Button, message, Modal, Spin } from 'antd';
import { useDpaeDetail } from '../hooks/use-dpae-detail';
import { useDeleteDpae } from '../hooks/use-delete-dpae';
import { useSubmitDpae } from '../hooks/use-submit-dpae';
import { useResubmitDpae } from '../hooks/use-resubmit-dpae';
import { useRevalidateDpae } from '../hooks/use-revalidate-dpae';
import { getStatusBadge, getUrgencyBadge } from '../utils';

type ModalDpaeDetailProps = {
  dpaeId: number | null;
  onClose: () => void;
  className?: string;
}

const ModalDpaeDetail: React.FC<ModalDpaeDetailProps> = ({
  dpaeId,
  onClose,
  className,
}) => {
  const { t } = useTranslation();
  const [alreadySubmitted, setAlreadySubmitted] = useState(false);
  const [editDrawerVisible, setEditDrawerVisible] = useState(false);
  const visible = !!dpaeId;
  
  const { dpae, isLoading: loading } = useDpaeDetail(
    dpaeId != null ? String(dpaeId) : null,
    visible,
  );
  const { deleteDpae: deleteDpaeMutate, isLoading: deleteLoading } = useDeleteDpae(
    () => {
      message.success(t('dpae.delete-success'));
      onClose();
    },
    handleError
  );
  const { submitDpae: submitDpaeMutate, isLoading: submitLoading } = useSubmitDpae(
    () => {
      message.success(t('dpae.submit-success'))
      onClose();
    },
    (error: any) => {
      if (error?.response?.error) {
        message.error(error.response.error);
      } else {
        handleError(error);
      }
    }
  );
  const { resubmitDpae: resubmitDpaeMutate, isLoading: resubmitLoading } = useResubmitDpae(
    () => {
      message.success(t('dpae.resubmit-success'));
      onClose();
    },
    (error: any) => {
      if (error?.response?.error) {
        message.error(error.response.error);
      } else {
        handleError(error);
      }
    }
  );

  const { revalidateDpae: revalidateDpaeMutate, isLoading: revalidateLoading } = useRevalidateDpae(
    (response) => {
      if (response.success) {
        message.success(t('dpae.revalidate-success', 'Code APE vérifié, la DPAE peut maintenant être soumise'));
      } else {
        message.warning(t('dpae.revalidate-still-invalid', 'La DPAE comporte encore des erreurs à corriger'));
      }
    },
    (error: any) => {
      if (error?.response?.error) {
        message.error(error.response.error);
      } else {
        handleError(error);
      }
    }
  );

  const actionLoading = deleteLoading || submitLoading || resubmitLoading || revalidateLoading;

  const handleSubmit = () => {
    if (dpae?.tracking.can_submit && dpae?.id) {
      submitDpaeMutate(dpae.id);
    }
  };

  const handleRevalidate = () => {
    if (!dpae?.id) return;
    revalidateDpaeMutate(dpae.id);
  };

  const handleResubmit = () => {
    if (!dpae?.id) return;
    Modal.confirm({
      title: t('dpae.resubmit-confirm.title'),
      content: t('dpae.resubmit-confirm.content'),
      okText: t('dpae.resubmit'),
      cancelText: t('GLOBAL.CANCEL'),
      onOk: () => resubmitDpaeMutate(dpae.id),
    });
  };

  const handleDelete = () => {
    Modal.confirm({
      className: 'modal-danger',
      title: t('dpae.delete-confirmation.title'),
      content: t('dpae.delete-confirmation.content'),
      okText: t('GLOBAL.REMOVE'),
      okType: 'danger',
      cancelText: t('GLOBAL.CANCEL'),
      onOk: () => deleteDpaeMutate(String(dpaeId)),
    });
  };

  const handleEdit = () => {
    setEditDrawerVisible(true);
  };

  const handleClose = () => {
    setAlreadySubmitted(false);
    setEditDrawerVisible(false);
    onClose();
  };

  const canEdit =
    dpae &&
    (dpae.status === 'draft' || dpae.status === 'validated') &&
    !alreadySubmitted;
  const canDelete = dpae && !['accepted', 'pending'].includes(dpae.status);
  const canResubmit = dpae && (dpae.status === 'rejected' || dpae.status === 'error');
  // Brouillon/validée mais pas encore soumissible (ex: code APE manquant à la
  // création) : proposer de revalider sans tout ressaisir.
  const canRevalidate =
    dpae &&
    !canResubmit &&
    !dpae.tracking.can_submit &&
    !['submitted', 'accepted', 'pending'].includes(dpae.status);

  return (
    <>
      <Modal
        title={dpae ? `${t('dpae.title')} - ${dpae.employee?.first_name} ${dpae.employee?.last_name}` : ''}
        className={className}
        visible={visible}
        onCancel={handleClose}
        width={800}
        destroyOnClose
        forceRender
        footer={
          <div
              style={{
                display: 'flex',
                padding: '5px',
                height: '50px',
                gap: 12,
              }}
            >
              {canDelete && (
                <Button
                  danger
                  loading={actionLoading}
                  onClick={handleDelete}
                  size="large"
                  style={{ flex: 1, backgroundColor: colors.red, color: '#fff' }}
                >
                  {t('dpae.delete')}
                </Button>
              )}
              {canEdit && (
                <Button
                  type="primary"
                  onClick={handleEdit}
                  size="large"
                  style={{ flex: 1 }}
                >
                  {t('dpae.edit')}
                </Button>
              )}
              {dpae && dpae.tracking.can_submit && (
                <Button
                  type="primary"
                  loading={actionLoading}
                  onClick={handleSubmit}
                  size="large"
                  style={{ flex: 1, backgroundColor: colors.blue, borderColor: colors.blue }}
                >
                  {t('dpae.submit')}
                </Button>
              )}
              {canRevalidate && (
                <Button
                  type="primary"
                  loading={actionLoading}
                  onClick={handleRevalidate}
                  size="large"
                  style={{ flex: 1 }}
                >
                  {t('dpae.revalidate', 'Revérifier le code APE')}
                </Button>
              )}
              {canResubmit && (
                <Button
                  type="primary"
                  loading={actionLoading}
                  onClick={handleResubmit}
                  size="large"
                  style={{ flex: 1 }}
                >
                  {t('dpae.resubmit')}
                </Button>
              )}
            </div>
        }
      >
        {loading || !dpae ? (
          <div style={{ padding: 40, textAlign: 'center' }}>
            <Spin size="large" />
          </div>
        ) : (
          <>
            <div
              style={{
                maxHeight: 500,
                overflowY: 'auto',
              }}
            >
              {alreadySubmitted && (
                <div
                  style={{
                    padding: 12,
                    marginBottom: 16,
                    background: '#fff7e6',
                    border: '1px solid #ffd591',
                    borderRadius: 8,
                  }}
                >
                  {t('dpae.already-submitted')}
                </div>
              )}
              <DpaeDetailSections
                dpae={dpae}
                getStatusBadge={(status) => getStatusBadge(status, t(`dpae.statuses.${status}`))}
                getUrgencyBadge={(urgency) => getUrgencyBadge(urgency, t(`dpae.urgency.${urgency}`))}
              />
            </div>
          </>
        )}
      </Modal>
      <DrawerCreateDpaeManual
        visible={editDrawerVisible}
        onClose={() => setEditDrawerVisible(false)}
        onSuccess={() => setEditDrawerVisible(false)}
        mode="edit"
        dpaeId={dpae?.id ?? null}
        dpaeToEdit={dpae}
      />
    </>
  );
};

const ModalDpaeDetailStyled = styled(ModalDpaeDetail)`
  .ant-modal-body {
    padding-top: 0;
    padding-bottom: 0;
  }
`;

export default ModalDpaeDetailStyled;
