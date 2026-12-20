import TableView from '@/layouts/TableView';
import colors from '@/styles/colors';
import { handleError } from '@/utils';
import { message, Modal, Table } from 'antd';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import Header from '../components/Header';
import { useArchivedCategoriesTable, useArchivedResources, useRestoreCategory } from '../hooks';
import { ArchivedResource } from '../types';

const DEFAULT_PER_PAGE = 15;

const CategoriesListPage: React.FC = () => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const history = useHistory();
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [perPage, setPerPage] = useState<number>(DEFAULT_PER_PAGE);

  const { archivedResources, meta, isLoading } = useArchivedResources(page, perPage, searchTerm);
  const { restoreCategory, isLoading: isRestoring } = useRestoreCategory(
    () => message.success(t('settings.attributes.archived.restore-success')),
    (error) => handleError(error),
  );

  const onWantToRestoreCategory = (resource: ArchivedResource) => {
    Modal.confirm({
      title: t('settings.attributes.archived.restore-category.title'),
      icon: null,
      content: t('settings.attributes.archived.restore-category.content'),
      cancelText: t('GLOBAL.CANCEL'),
      okText: t('settings.attributes.archived.restore'),
      onOk: () => restoreCategory(resource.id),
      onCancel: () => {},
    });
  };

  const onSearchChange = (value: string) => {
    setSearchTerm(value);
    setPage(1);
  };

  const onRow = (resource: ArchivedResource) => ({
    onClick: () => {
      history.push(`/app/settings/attributes/archived/${resource.id}`);
    },
  });

  const { columns } = useArchivedCategoriesTable(onWantToRestoreCategory);

  const tableLoading = isLoading || isRestoring;

  return (
    <React.Fragment>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 15 }}>
        <h2 style={{ marginBottom: 0 }}>{t('settings.attributes.archived.menu-title')}</h2>
      </div>
      <span style={{ color: colors.grey }}>{t('settings.attributes.archived.description')}</span>
      <div style={{ backgroundColor: 'white', padding: 25, borderRadius: 10, marginTop: 25 }}>
        <TableView>
          <Header disabled={tableLoading} onSearchChange={onSearchChange} />
          <Table
            className="row-clickable"
            loading={tableLoading}
            dataSource={archivedResources}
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
            onRow={onRow}
          />
        </TableView>
      </div>
    </React.Fragment>
  );
};

export default CategoriesListPage;
