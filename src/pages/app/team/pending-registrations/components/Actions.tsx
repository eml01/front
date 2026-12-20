import React from 'react';
import { Button, Modal, Tooltip } from 'antd';
import { useTranslation } from 'react-i18next';
import Icon from '@/components/icon/Icon';
import {
  useCompletePendingRegistration,
  useDeletePendingRegistration,
  useReopenPendingRegistration,
  useRestorePendingRegistration,
  useSendRegistrationForm,
} from '../hooks';
import { V4PendingRegistration } from '../types';

type Props = {
  registration: V4PendingRegistration;
  onLinkToUser: (registration: V4PendingRegistration) => void;
  onShowAudits: (registration: V4PendingRegistration) => void;
};

const Actions: React.FC<Props> = ({ registration, onLinkToUser, onShowAudits }) => {
  const { t } = useTranslation();
  const { sendForm, isSending } = useSendRegistrationForm();
  const { completeRegistration, isCompleting } = useCompletePendingRegistration();
  const { restoreRegistration, isRestoring } = useRestorePendingRegistration();
  const { reopenRegistration, isReopening } = useReopenPendingRegistration();
  const { deleteRegistration } = useDeletePendingRegistration();

  const onDelete = () => {
    Modal.confirm({
      className: 'modal-danger',
      title: t('pending-registrations.messages.delete-confirm-title'),
      content: t('pending-registrations.messages.delete-confirm-content'),
      okText: t('GLOBAL.DELETE'),
      okButtonProps: { danger: true },
      cancelText: t('GLOBAL.CANCEL'),
      onOk: () => deleteRegistration(registration.hash),
    });
  };

  return (
    <div>
      {registration.can_send && (
        <Tooltip overlay={<span>{t('pending-registrations.actions.send-form')}</span>}>
          <Button type="link" loading={isSending} onClick={() => sendForm(registration.hash)}>
            {!isSending && <Icon icon={['far', 'paper-plane']} />}
          </Button>
        </Tooltip>
      )}
      {!registration.needs_correct_email && !registration.completed_at && !registration.deleted_at && (
        <Tooltip overlay={<span>{t('SELF_SERVICE.ACTIONS.MARK_AS_COMPLETED')}</span>}>
          <Button type="link" loading={isCompleting} onClick={() => completeRegistration(registration.hash)}>
            {!isCompleting && <Icon icon={['fas', 'check']} />}
          </Button>
        </Tooltip>
      )}
      {registration.can_link && !registration.deleted_at && (
        <Tooltip overlay={<span>{t('SELF_SERVICE.ACTIONS.LINK_TO_USER')}</span>}>
          <Button type="link" onClick={() => onLinkToUser(registration)}>
            <Icon icon={['fas', 'shuffle']} />
          </Button>
        </Tooltip>
      )}
      {registration.can_restore && (
        <Tooltip overlay={<span>{t('pending-registrations.actions.restore')}</span>}>
          <Button type="link" loading={isRestoring} onClick={() => restoreRegistration(registration.hash)}>
            {!isRestoring && <Icon icon={['fas', 'arrows-rotate']} />}
          </Button>
        </Tooltip>
      )}
      {/* Only a registration nobody linked: a linked one stands on the employee it was merged into. */}
      {registration.can_reopen && (
        <Tooltip overlay={<span>{t('pending-registrations.actions.reopen')}</span>}>
          <Button type="link" loading={isReopening} onClick={() => reopenRegistration(registration.hash)}>
            {!isReopening && <Icon icon={['fas', 'rotate-left']} />}
          </Button>
        </Tooltip>
      )}
      <Tooltip overlay={<span>{t('pending-registrations.audits.title')}</span>}>
        <Button type="link" onClick={() => onShowAudits(registration)}>
          <Icon icon={['fas', 'clock-rotate-left']} />
        </Button>
      </Tooltip>
      {registration.can_delete && !registration.completed_at && (
        <Tooltip overlay={<span>{t('GLOBAL.DELETE')}</span>}>
          <Button type="link" danger onClick={onDelete}>
            <Icon icon={['far', 'trash-can']} />
          </Button>
        </Tooltip>
      )}
    </div>
  );
};

export default Actions;
