import Icon from '@/components/icon/Icon';
import { JobTemplate } from '@/pages/app/team/recruitment/types';
import {
  useCreateJobFromTemplate,
  useDeleteJobTemplate,
  useDuplicateJobTemplate,
  useJobTemplates,
} from '@/pages/app/team/recruitment/hooks/useJobTemplates';
import { apiErrorMessage } from '@/pages/app/team/recruitment/utils';
import { EmptyState, Panel } from '@/pages/app/team/recruitment/components';
import { Alert, Button, Spin, Table, message } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory, useRouteMatch } from 'react-router-dom';
import styled from 'styled-components';
import { useJobTemplateColumns } from './hooks/use-job-template-columns';
import { recruitmentTable } from '@/pages/app/team/recruitment/styles/table';

const JobTemplatesList: React.FC<{ className?: string }> = ({ className }) => {
  const { t } = useTranslation('recruitment');
  const history = useHistory();
  const { url } = useRouteMatch();
  const { data, isLoading, isError } = useJobTemplates({ perPage: 100 });
  const templates = data?.templates ?? [];
  const createJob = useCreateJobFromTemplate();
  const duplicate = useDuplicateJobTemplate();
  const remove = useDeleteJobTemplate();
  const onSaveError = () => message.error(t('COMMON.SAVE_ERROR'));
  const onDeleteError = () => message.error(t('COMMON.DELETE_ERROR'));

  const useTemplate = (tpl: JobTemplate) =>
    createJob.mutate(tpl.id, {
      onSuccess: (jobId) => {
        message.success(t('SETTINGS.JOB_TEMPLATES.JOB_CREATED'));
        history.push(url.replace(/\/settings\/job-templates$/, `/jobs/${jobId}`));
      },
      onError: (e) => message.error(apiErrorMessage(e, t('COMMON.SAVE_ERROR'))),
    });

  const columns = useJobTemplateColumns({
    onUse: useTemplate,
    onDuplicate: (tpl) => duplicate.mutate(tpl.id, { onError: onSaveError }),
    onEdit: (tpl) => history.push(`${url}/${tpl.id}/edit`),
    onDelete: (tpl) => remove.mutate(tpl.id, { onError: onDeleteError }),
  });

  if (isLoading) {
    return (
      <div className={className}>
        <Spin className="centered-spin" />
      </div>
    );
  }
  if (isError) {
    return (
      <div className={className}>
        <Alert className="error-alert" type="error" showIcon message={t('COMMON.LOAD_ERROR')} />
      </div>
    );
  }

  return (
    <div className={className}>
      <div className="list-header">
        <Button type="primary" icon={<Icon icon={['fas', 'plus']} />} onClick={() => history.push(`${url}/new`)}>
          {t('SETTINGS.JOB_TEMPLATES.NEW')}
        </Button>
      </div>

      {templates.length === 0 ? (
        <EmptyState icon={['far', 'rectangle-list']} title={t('EMPTY.TEMPLATES.TITLE')} description={t('EMPTY.TEMPLATES.DESC')} />
      ) : (
        <Panel>
          <Table<JobTemplate> dataSource={templates} columns={columns} rowKey="id" pagination={{ hideOnSinglePage: true }} />
        </Panel>
      )}
    </div>
  );
};

const JobTemplatesListStyled = styled(JobTemplatesList)`
  ${recruitmentTable}

  .centered-spin {
    display: block;
    margin: 40px auto;
  }

  .error-alert {
    margin-top: 16px;
  }

  .list-header {
    display: flex;
    justify-content: flex-end;
    align-items: center;
    margin-bottom: 16px;
  }

  .name-cell {
    font-weight: 700;
  }

  .row-actions {
    display: flex;
    gap: 2px;
  }
`;

export default JobTemplatesListStyled;
