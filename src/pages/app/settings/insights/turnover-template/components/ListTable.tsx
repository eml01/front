import React, { FC, useState } from 'react';
import styled from 'styled-components';
import { Button, Table } from 'antd';
import { useHistory } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { generateEmptyTemplate } from '../utils';
import { ComponentCreateTemplate } from '../types';
import { UploadTemplateModal } from '../components';
import { useTurnoverTemplateDelete, useTurnoverTemplates, useTurnoverTemplateListTable } from '../hooks';

type ListTableProps = {
  hours: number[];
  sectionEnabled: boolean;
  onChangeCreateTemplate: (template: ComponentCreateTemplate | null) => void;
  className?: string;
};

const ListTable: FC<ListTableProps> = ({ className, hours, sectionEnabled, onChangeCreateTemplate }) => {
  const history = useHistory();
  const { t } = useTranslation();

  const { turnoverTemplates, loading } = useTurnoverTemplates();
  const { deleteTemplate, isLoading: deleteLoading } = useTurnoverTemplateDelete();
  const { columns } = useTurnoverTemplateListTable(deleteLoading, (templateId) => deleteTemplate(templateId));

  const [uploadModalVisible, setUploadModalVisible] = useState(false);

  const onTemplateGo = (templateId: string) => {
    return {
      onClick: () => {
        history.push(`/app/settings/insights/turnover-templates/edit`, { templateId });
      },
    };
  };

  const onCreateTemplateGo = () => {
    onChangeCreateTemplate(generateEmptyTemplate(hours));
    history.push(`/app/settings/insights/turnover-templates/create`, {
      templateId: null,
    });
  };

  if (loading || !turnoverTemplates) {
    return null;
  }

  return (
    <div className={className}>
      <div className={'header-wrapper'}>
        <Button className="add-btn" type="primary" onClick={onCreateTemplateGo}>
          <i className="icon-plus" /> {t('SETTINGS.INSIGHTS.TURNOVER_TEMPLATES.CREATE_TEMPLATE')}
        </Button>
      </div>
      <Table
        rowKey="id"
        dataSource={turnoverTemplates}
        columns={columns}
        loading={loading}
        pagination={false}
        showHeader={false}
        onRow={({ id }) => onTemplateGo(id)}
      />
      <UploadTemplateModal
        sectionEnabled={sectionEnabled}
        isVisible={uploadModalVisible}
        onVisibilityChange={(newVisibility) => setUploadModalVisible(newVisibility)}
      />
    </div>
  );
};

export const ListTableStyled = styled(ListTable)`
  background-color: white;
  padding: 20px;

  .header-wrapper {
    display: flex;
    align-items: center;
    margin-bottom: 20px;
    justify-content: space-between;

    i {
      margin-right: 5px;
    }
  }

  td {
    cursor: pointer;
    padding: 10px !important;
  }

  .template-actions-wrapper {
    display: flex;
    align-items: center;
    justify-content: flex-end;
  }
`;
