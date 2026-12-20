import { useAppState } from '@/hooks/use-app-state';
import { Modal, Select } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { AddMemberModalProps } from './types';

const AddMemberModal: React.FC<AddMemberModalProps> = ({
  visible,
  loading,
  selectedUserRecordIds,
  members,
  onCancel,
  onConfirm,
  onSelectionChange,
}) => {
  const { t } = useTranslation();
  const { users } = useAppState();

  return (
    <Modal
      title={t('CONVERSATIONS.MEMBERS.ADD_MEMBERS')}
      visible={visible}
      onCancel={onCancel}
      onOk={onConfirm}
      confirmLoading={loading}
    >
      <p>{t('CONVERSATIONS.SELECT_MEMBERS_PLACEHOLDER')}</p>
      <Select
        mode="multiple"
        showSearch
        optionFilterProp="label"
        value={selectedUserRecordIds}
        onChange={onSelectionChange as any}
        placeholder={t('CONVERSATIONS.SELECT_MEMBERS_PLACEHOLDER')}
        style={{ width: '100%' }}
        size="large"
        filterOption={(input, option) => {
          if (!option) return false;
          const label = option.label ?? '';
          if (typeof label !== 'string') return false;
          return label.toLowerCase().includes(input.toLowerCase());
        }}
      >
        {users.map((user) => {
          const isMember = members.some((member) => member.ressource_record_id === user.recordId);
          const optionLabel = user.displayName;
          return (
            <Select.Option key={user.recordId} value={user.recordId} disabled={isMember} label={optionLabel}>
              <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>{user.displayName}</span>
                {isMember && (
                  <span style={{ color: '#888', marginLeft: 8, fontSize: 12 }}>
                    {t('CONVERSATIONS.MEMBERS.ALREADY_IN_CONVERSATION')}
                  </span>
                )}
              </span>
            </Select.Option>
          );
        })}
      </Select>
    </Modal>
  );
};

export default AddMemberModal;
