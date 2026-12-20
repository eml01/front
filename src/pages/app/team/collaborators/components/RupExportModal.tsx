import React, { FC, useContext, useState } from 'react';
import styled from 'styled-components';
import RemovableTag from '@/pages/app/components/RemovableTag';
import { useTranslation } from 'react-i18next';
import { Modal, Select } from 'antd';
import { useAppState } from '@/hooks/use-app-state';

export type RupExportModalProps = {
  className?: string;
  visible: boolean;
  onVisibilityChange: (visible: boolean) => void;
  onExport: (userCategoryIds: string[]) => void;
};

const RupExportModal: FC<RupExportModalProps> = ({
  visible,
  onVisibilityChange,
  onExport,
  className,
}) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const { userCategories } = useAppState();
  const [selectedUserCategoryIds, setSelectedUserCategoryIds] = useState<string[]>([]);

  const onCancel = () => {
    onVisibilityChange(false);
    setSelectedUserCategoryIds([]);
  };

  const handleExport = () => {
    onExport(selectedUserCategoryIds);
    onCancel();
  };

  return (
    <Modal
      title={t('USERS.RUP.EXPORT_MODAL_TITLE')}
      className={className}
      visible={visible}
      onCancel={onCancel}
      onOk={handleExport}
      okText={t('GLOBAL.EXPORT')}
      cancelText={t('GLOBAL.CANCEL')}
    >
      <div className="rup-export-modal-content">
        <span className="input-title">{t('USERS.RUP.EXPORT_MODAL_SELECT_CATEGORIES')}</span>
        <Select
          mode="multiple"
          allowClear
          className="select-input"
          value={selectedUserCategoryIds}
          placeholder={t('USERS.RUP.EXPORT_MODAL_PLACEHOLDER')}
          onChange={(v) => setSelectedUserCategoryIds(v)}
          getPopupContainer={(trigger) => trigger.parentNode || document.body}
          tagRender={({ label, value, onClose }) => {
            const userCategory = userCategories?.find((c) => c.id === value);
            return (
              <RemovableTag
                className="removable-tag"
                title={label as string}
                backgroundColor={userCategory?.background || userCategory?.color || '#c6c6c6'}
                onRemove={() => onClose()}
              />
            );
          }}
        >
          {userCategories?.map((category) => (
            <Select.Option key={category.id!} value={category.id!}>
              {category.name}
            </Select.Option>
          ))}
        </Select>
      </div>
    </Modal>
  );
};

const RupExportModalStyled = styled(RupExportModal)`
  .rup-export-modal-content {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .input-title {
    font-size: 14px;
  }

  .removable-tag {
    margin-top: 4px;
  }

  .select-input {
    width: 100%;
  }
`;

export default RupExportModalStyled;
