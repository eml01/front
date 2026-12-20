import { useRandstadTalents } from '@/pages/app/components/hooks';
import { RandstadTalent } from '@/pages/app/components/types';
import AppContext from '@/pages/app/context';
import { SearchOutlined } from '@ant-design/icons';
import { Button, Input, Modal, Table } from 'antd';
import { ColumnsType } from 'antd/es/table';
import React, { FC, useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

type ModalSelectRandstadTalentProps = {
  visible: boolean;
  locationId?: string;
  onSelect: (talent: RandstadTalent) => void;
  onClose: () => void;
};

const PER_PAGE = 10;

const ModalSelectRandstadTalent: FC<ModalSelectRandstadTalentProps> = ({
  visible,
  locationId,
  onSelect,
  onClose,
}) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId },
  } = useContext(AppContext);

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  // Debounce the search input (~300ms) before it feeds the query, and reset
  // to the first page whenever the term changes.
  useEffect(() => {
    const handle = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 300);
    return () => {
      clearTimeout(handle);
    };
  }, [searchInput]);

  // Reset local state each time the modal is (re)opened or the location changes.
  useEffect(() => {
    if (visible) {
      setSearchInput('');
      setSearch('');
      setPage(1);
    }
  }, [visible, locationId]);

  const { talents, total, loading } = useRandstadTalents({
    departmentId: activeDepartmentId ?? '',
    locationId,
    search: search || undefined,
    page,
    perPage: PER_PAGE,
    enabled: visible,
  });

  const columns: ColumnsType<RandstadTalent> = [
    {
      title: t('GLOBAL.NAME'),
      key: 'name',
      render: (_, talent) => [talent.firstName, talent.lastName].filter(Boolean).join(' ') || '-',
    },
    {
      title: t('GLOBAL.EMAIL'),
      key: 'email',
      dataIndex: 'email',
      render: (email: string | null) => email || '-',
    },
    {
      title: '',
      key: 'action',
      align: 'right',
      width: 100,
      render: (_, talent) => (
        <Button type="primary" size="small" onClick={() => onSelect(talent)}>
          {t('interim.talent-select-action')}
        </Button>
      ),
    },
  ];

  return (
    <Modal
      title={t('interim.talent-modal-title')}
      visible={visible}
      onCancel={onClose}
      destroyOnClose
      width={640}
      footer={[
        <Button key="back" onClick={onClose}>
          {t('GLOBAL.CANCEL')}
        </Button>,
      ]}
    >
      <Input
        allowClear
        prefix={<SearchOutlined />}
        placeholder={t('interim.talent-search-placeholder')}
        value={searchInput}
        onChange={(e) => setSearchInput(e.target.value)}
        style={{ marginBottom: 16 }}
      />
      <Table<RandstadTalent>
        size="small"
        rowKey="id"
        columns={columns}
        dataSource={talents}
        loading={loading}
        locale={{ emptyText: t('interim.talent-empty') }}
        pagination={{
          current: page,
          pageSize: PER_PAGE,
          total,
          showSizeChanger: false,
          onChange: (nextPage) => setPage(nextPage),
        }}
      />
    </Modal>
  );
};

export default ModalSelectRandstadTalent;
