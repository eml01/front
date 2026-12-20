import TableView from '@/layouts/TableView';
import { handleError } from '@/utils';
import { Alert, Button, message, Modal, Table } from 'antd';
import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory, useParams } from 'react-router-dom';
import Header from '../components/Header';
import {
  useArchivedAttributesTable,
  useArchivedRecords,
  useArchivedResources,
  useRestoreCategory,
  useRestoreRecord,
} from '../hooks';
import { ArchivedAttribute, ArchivedResource } from '../types';

const ARCHIVED_LIST_PATH = '/app/settings/attributes/archived';
const DEFAULT_PER_PAGE = 15;

const CategoryDetailsPage: React.FC = () => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const history = useHistory();
  const { id } = useParams<{ id: string }>();
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [perPage, setPerPage] = useState<number>(DEFAULT_PER_PAGE);

  const onRestoreSuccess = () => message.success(t('settings.attributes.archived.restore-success'));
  const onRestoreError = (error: unknown) => handleError(error);

  const { archivedResources, isLoading: isLoadingResources } = useArchivedResources(1, 100);
  const { archivedRecords, meta, isLoading: isLoadingRecords } = useArchivedRecords(id, page, perPage, searchTerm);
  const { restoreCategory, isLoading: isRestoringCategory } = useRestoreCategory(onRestoreSuccess, onRestoreError);
  const { restoreRecord, isLoading: isRestoringRecord } = useRestoreRecord(onRestoreSuccess, onRestoreError);

  const resource = useMemo<ArchivedResource | null>(
    () => archivedResources.find((r) => r.id === id) || null,
    [archivedResources, id],
  );

  useEffect(() => {
    if (!isLoadingResources && !resource) {
      history.replace(ARCHIVED_LIST_PATH);
    }
  }, [isLoadingResources, resource, history]);

  const onWantToRestoreCategory = (target: ArchivedResource) => {
    Modal.confirm({
      title: t('settings.attributes.archived.restore-category.title'),
      icon: null,
      content: t('settings.attributes.archived.restore-category.content'),
      cancelText: t('GLOBAL.CANCEL'),
      okText: t('settings.attributes.archived.restore'),
      onOk: () => restoreCategory(target.id),
      onCancel: () => {},
    });
  };

  const onWantToRestoreAttribute = (attribute: ArchivedAttribute) => {
    Modal.confirm({
      title: t('settings.attributes.archived.restore-attribute.title'),
      icon: null,
      content: t('settings.attributes.archived.restore-attribute.content'),
      cancelText: t('GLOBAL.CANCEL'),
      okText: t('settings.attributes.archived.restore'),
      onOk: () => resource && restoreRecord({ resourceId: resource.id, recordId: attribute.id }),
      onCancel: () => {},
    });
  };

  const onSearchChange = (value: string) => {
    setSearchTerm(value);
    setPage(1);
  };

  const onBack = () => {
    history.push(ARCHIVED_LIST_PATH);
  };

  const { columns } = useArchivedAttributesTable(resource, onWantToRestoreAttribute);

  const tableLoading = isLoadingResources || isLoadingRecords || isRestoringCategory || isRestoringRecord;

  return (
    <React.Fragment>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 15 }}>
        <i className="icon-angle-left" style={{ fontSize: 16, cursor: 'pointer' }} onClick={onBack} />
        <h2 style={{ marginBottom: 0, marginLeft: -10 }}>{resource?.name || ''}</h2>
      </div>
      <div style={{ backgroundColor: 'white', padding: 25, borderRadius: 10, marginTop: 25 }}>
        <TableView>
          <Header disabled={tableLoading} onSearchChange={onSearchChange} />
          {resource?.archived && (
            <Alert
              type="warning"
              showIcon
              style={{ marginBottom: 15 }}
              action={
                <Button type="text" onClick={() => onWantToRestoreCategory(resource)}>
                  {t('settings.attributes.archived.restore-category.button')}
                </Button>
              }
              message={t('settings.attributes.archived.category-archived-banner')}
            />
          )}
          <Table
            loading={tableLoading}
            dataSource={archivedRecords}
            columns={columns}
            rowKey="id"
            pagination={{
              current: page,
              pageSize: perPage,
              total: meta?.total ?? 0,
              style: {
                marginRight: '16px',
              },
              onChange: (nextPage, nextPerPage) => {
                setPage(nextPage);
                if (nextPerPage && nextPerPage !== perPage) setPerPage(nextPerPage);
              },
              showSizeChanger: true,
            }}
          />
        </TableView>
      </div>
    </React.Fragment>
  );
};

export default CategoryDetailsPage;
