import { Button, Tooltip } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';

type Props = {
  className?: string;
  contractTemplateId: string;
};

const EditContractTemplateZones: React.FC<Props> = ({ className, contractTemplateId }) => {
  const { t } = useTranslation();
  const history = useHistory();

  const onEditZones = () => {
    history.push(`/app/documents/contracts/templates/${contractTemplateId}/zones`);
  };

  return (
    <div className={className}>
      <Tooltip title={t('documents.zones.editor-title')}>
        <Button type="ghost" className="action" onClick={onEditZones}>
          <i className="icon-grid" />
        </Button>
      </Tooltip>
    </div>
  );
};

export default styled(EditContractTemplateZones)``;
