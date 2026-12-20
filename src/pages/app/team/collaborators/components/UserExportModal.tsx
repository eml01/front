import React, { FC, useMemo, useState } from 'react';
import colors from '@/styles/colors';
import styled from 'styled-components';
import Tag from '@/pages/app/components/Tag';
import RemovableTag from '@/pages/app/components/RemovableTag';
import { getContrast } from '@/utils';
import { useDownloadUsers } from '../hooks';
import { useTranslation } from 'react-i18next';
import { useAppState } from '@/hooks/use-app-state';
import { Button, message, Modal, Select } from 'antd';

export type UserExportModalProps = {
  className?: string;
  visible: boolean;
  onVisibilityChange: (visible: boolean) => void;
};

const UserExportModal: FC<UserExportModalProps> = ({ visible, onVisibilityChange, className }) => {
  const { t } = useTranslation();
  const { users, userCategories } = useAppState();
  const { downloadUsers } = useDownloadUsers(() => {
    message.success(t('team.exports.generating-export'));
    onCancel();
  });

  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const allUserIds = useMemo((): string[] => users.map((u) => u.recordId!), [users]);

  const onCancel = () => {
    onVisibilityChange(false);
    setSelectedUsers([]);
  };

  const onDownloadRequest = () => {
    downloadUsers({ userIds: selectedUsers });
  };

  return (
    <Modal
      title={t('team.exports.modal-title')}
      className={className}
      visible={visible}
      onCancel={onCancel}
      onOk={onDownloadRequest}
      okText={t('team.exports.export')}
      okButtonProps={{ disabled: !selectedUsers.length }}
    >
      <div className={'header'}>
        <span className={'input-title'}>{t('team.exports.input-name')}</span>
        <Button
          type={'text'}
          onClick={() => setSelectedUsers((prev) => (prev.length === allUserIds.length ? [] : allUserIds))}
        >
          {t(selectedUsers.length === allUserIds.length ? 'team.exports.unselect-all' : 'team.exports.select-all')}
        </Button>
      </div>
      <Select
        mode={'multiple'}
        allowClear
        maxTagCount={5}
        className={'select-input'}
        value={selectedUsers}
        optionFilterProp={'filterValue'}
        placeholder={t('team.exports.placeholder')}
        onChange={(v) => setSelectedUsers(v)}
        getPopupContainer={(trigger) => trigger}
        tagRender={({ label, onClose }) => {
          return (
            <RemovableTag
              className={'removable-tag'}
              title={(label as any)?.[0]}
              onRemove={() => onClose()}
              color={'#fff'}
              backgroundColor={'#000'}
            />
          );
        }}
      >
        {users.map((u) => {
          const category = userCategories.find((c) => c.id === u?.category?.id);
          return (
            <Select.Option key={u.recordId} value={u.recordId} filterValue={u.displayName}>
              <span>{u.displayName}</span>
              {category && (
                <Tag
                  className={'tag'}
                  name={category.name}
                  background={category.color}
                  color={getContrast(category.color || '#000')}
                />
              )}
            </Select.Option>
          );
        })}
      </Select>
    </Modal>
  );
};

const UserExportModalStyled = styled(UserExportModal)`
  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;

    .input-title {
      font-size: 14px;
    }

    button {
      background: none;
      color: ${colors.green};
    }
  }

  .ant-select-item-option-content {
    display: flex;
    flex-direction: column;
  }

  .tag {
    width: fit-content;
  }
  
  .removable-tag {
    margin-top: 4px;
  }

  .select-input {
    width: 100%;
  }
`;

export default UserExportModalStyled;
