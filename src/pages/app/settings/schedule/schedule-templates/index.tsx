import React, { FC, useCallback, useState } from 'react';
import styled from 'styled-components';
import Header from './components/Header';
import TableView from '@/layouts/TableView';
import { useTranslation } from 'react-i18next';
import { Breadcrumb, message, Modal, Table } from 'antd';
import { useHistory, useParams, useRouteMatch } from 'react-router-dom';
import { V4ShiftTemplateDetailResponse, V4ShiftTemplateResponse } from './types';
import { EditDetailDrawerStyled as EditDetailDrawer } from './components/EditDetailDrawer';
import { EditTemplateDrawerStyled as EditTemplateDrawer } from './components/EditTemplateDrawer';
import {
  useScheduleTemplatesTable,
  useScheduleActiveTemplatesTable,
  useShiftTemplates,
  useShiftTemplateDetail,
  useDeleteShiftTemplate,
  useDeleteShiftTemplateDetail,
} from './hooks';

type ScheduleTemplatesProps = {
  className?: string;
}

const ScheduleTemplates: FC<ScheduleTemplatesProps> = ({ className }) => {
  const history = useHistory();
  const { url } = useRouteMatch();
  const { templateId: activeTemplateId } = useParams<{ templateId?: string }>();
  const { t } = useTranslation(undefined, { useSuspense: false });

  const [term, setTerm] = useState<string | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<V4ShiftTemplateResponse | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<V4ShiftTemplateDetailResponse | null>(null);

  const { shiftTemplates, loading } = useShiftTemplates();
  const { shifts, loadingDetail } = useShiftTemplateDetail(activeTemplateId ?? null);
  const { deleteShiftTemplate } = useDeleteShiftTemplate(
    () => {},
    () => {
      message.error(t('WEEK_TEMPLATES.MODAL_DELETE_TEMPLATE.MESSAGE_ERROR'));
    },
  );
  const { deleteShiftTemplateDetail } = useDeleteShiftTemplateDetail(
    () => {},
    () => {
      message.error(t('WEEK_TEMPLATES.MODAL_DELETE_TEMPLATE.MESSAGE_ERROR'));
    },
  );

  const filteredShiftTemplates = shiftTemplates.filter((template) =>
    template.name && term ? template.name.toLowerCase().includes(term.toLowerCase()) : true,
  );

  const templateForBreadcrumb = activeTemplateId
    ? filteredShiftTemplates.find((t) => t.id === activeTemplateId) ?? null
    : null;

  const baseUrl = activeTemplateId ? url.replace(/\/[^/]+$/, '') : url;

  const onWantToDelete = useCallback((shiftTemplateId: string) => {
    Modal.confirm({
      title: t('GLOBAL.DELETION'),
      icon: null,
      className: 'modal-danger',
      content: t('WEEK_TEMPLATES.MODAL_DELETE_TEMPLATE.CONTENT'),
      cancelText: t('GLOBAL.CANCEL'),
      okText: t('GLOBAL.REMOVE'),
      okType: 'danger',
      onOk: () => {
        deleteShiftTemplate(shiftTemplateId);
      },
      onCancel: () => {},
    });
  }, [t, deleteShiftTemplate]);

  const onWantToDeleteDetail = useCallback(
    (detailId: string) => {
      Modal.confirm({
        title: t('GLOBAL.DELETION'),
        icon: null,
        className: 'modal-danger',
        content: t('AVAILABILITIES.MODAL_DELETE.CONTENT'),
        cancelText: t('GLOBAL.CANCEL'),
        okText: t('GLOBAL.REMOVE'),
        okType: 'danger',
        onOk: () => {
          deleteShiftTemplateDetail({ templateId: activeTemplateId!, detailId });
        },
        onCancel: () => {},
      });
    },
    [t, activeTemplateId, deleteShiftTemplateDetail],
  );

  const onRow = useCallback(
    (template: V4ShiftTemplateResponse) => ({
      onClick: () => {
        history.push(`${baseUrl}/${template.id}`);
      },
    }),
    [history, baseUrl],
  );

  const { columns } = useScheduleTemplatesTable(
    (template) => setSelectedTemplate(template),
    onWantToDelete,
  );
  const { columns: shiftsColumns } = useScheduleActiveTemplatesTable(
    (detail) => setSelectedDetail(detail),
    onWantToDeleteDetail,
  );

  return (
    <div className={className}>
      <h2>{t('SETTINGS.SCHEDULES.SCHEDULE_TEMPLATES.TITLE')}</h2>
      {!!activeTemplateId && (
        <Breadcrumb separator=">">
          <Breadcrumb.Item onClick={() => history.push(baseUrl)}>
            {t('SETTINGS.SCHEDULES.SCHEDULE_TEMPLATES.TITLE')}
          </Breadcrumb.Item>
          <Breadcrumb.Item>{templateForBreadcrumb?.name}</Breadcrumb.Item>
        </Breadcrumb>
      )}
      <div style={{ backgroundColor: 'white', padding: 25, borderRadius: 10, marginTop: 25 }}>
        {!!activeTemplateId ? (
          <TableView>
            <Table
              className={className}
              loading={loadingDetail}
              dataSource={shifts}
              columns={shiftsColumns}
              rowKey={(record, index) => record.id ?? `detail-${index}`}
              pagination={false}
              scroll={{ x: 1640 }}
            />
          </TableView>
        ) : (
          <TableView>
            <Header disabled={false} setTerm={setTerm} />
            <Table
              className={className}
              loading={loading}
              dataSource={filteredShiftTemplates}
              columns={columns}
              rowKey="id"
              pagination={false}
              onRow={onRow}
              rowClassName="row-clickable"
            />
          </TableView>
        )}
      </div>
      <EditTemplateDrawer template={selectedTemplate} onClose={() => setSelectedTemplate(null)} />
      <EditDetailDrawer
        detail={selectedDetail}
        templateId={activeTemplateId ?? null}
        onClose={() => setSelectedDetail(null)}
      />
    </div>
  );
};

export default styled(ScheduleTemplates)`
  .ant-breadcrumb {
    .ant-breadcrumb-link {
      cursor: pointer;
    }
    ol {
      padding: 0;
    }
  }
`;
