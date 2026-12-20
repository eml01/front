import Icon from '@/components/icon/Icon';
import { ApplicationProfile, Reference } from '@/pages/app/team/recruitment/types';
import colors from '@/styles/colors';
import { Button, Tag } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import ConfirmDelete from '../../ConfirmDelete';
import IconAction from '../../IconAction';
import { REFERENCE_STATUS_COLOR, TabPaneStyled } from './drawerTabShared';

export const ReferencesTab: React.FC<{
  app: ApplicationProfile;
  readOnly?: boolean;
  onAdd: () => void;
  onEdit: (ref: Reference) => void;
  onDelete: (referenceId: string) => void;
}> = ({ app, readOnly, onAdd, onEdit, onDelete }) => {
  const { t } = useTranslation('recruitment');
  return (
    <ReferencesTabStyled>
      {!readOnly && (
        <Button
          className="add-button"
          size="small"
          type="primary"
          icon={<Icon icon={['fas', 'plus']} />}
          onClick={onAdd}
        >
          {t('REFERENCE.TITLE_NEW')}
        </Button>
      )}
      {app.references.length === 0 && <div className="empty-hint">{t('DRAWER.EMPTY.REFERENCES')}</div>}
      {app.references.map((ref) => (
        <div className="ref-row" key={ref.id}>
          <div className="flex1">
            <div className="row-head">
              <b>{ref.name}</b>
              <Tag className="status-tag" color={REFERENCE_STATUS_COLOR[ref.status]}>
                {t(`REFERENCE_STATUS.${ref.status.toUpperCase()}`)}
              </Tag>
            </div>
            {(ref.relationship || ref.company || ref.position) && (
              <div className="sub-meta">
                {[ref.relationship, ref.position, ref.company].filter(Boolean).join(' · ')}
              </div>
            )}
            {(ref.email || ref.phone) && (
              <div className="sub-meta">{[ref.email, ref.phone].filter(Boolean).join(' · ')}</div>
            )}
            {ref.feedback && <div className="margin-top-4">{ref.feedback}</div>}
          </div>
          {!readOnly && (
            <>
              <IconAction
                title={t('COMMON.EDIT')}
                icon={<Icon icon={['far', 'pen-to-square']} />}
                onClick={() => onEdit(ref)}
              />
              <ConfirmDelete okText={t('COMMON.DELETE')} onConfirm={() => onDelete(ref.id)}>
                <IconAction title={t('COMMON.DELETE')} icon={<Icon icon={['fas', 'trash-can']} />} danger />
              </ConfirmDelete>
            </>
          )}
        </div>
      ))}
    </ReferencesTabStyled>
  );
};

const ReferencesTabStyled = styled(TabPaneStyled)`
  .ref-row {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    padding: 8px 0;
    border-bottom: 1px solid ${colors.greyLight};
  }
`;
