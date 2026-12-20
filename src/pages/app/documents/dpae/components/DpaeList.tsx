import React, { useEffect, useMemo, useState } from 'react';
import Header from './Header';
import TableView from '@/layouts/TableView';
import ModalDpaeDetail from './ModalDpaeDetail';
import DrawerCreateDpaeManual from './DrawerCreateDpaeManual';
import DpaeSettingsBanner from './DpaeSettingsBanner';
import { Table } from 'antd';
import { useDpaeColumns } from '../hooks/use-dpae-columns';
import { useDpaeList } from '../hooks/use-dpae-list';
import { useHistory, useLocation } from 'react-router-dom';
import { parseFiltersFromSearch } from '../utils';

import type { DpaeListItem, DpaeStatus, DpaeUrgency } from '../type';

const DpaeList: React.FC = () => {
  const history = useHistory();
  const location = useLocation();
  const initialFilters = useMemo(() => parseFiltersFromSearch(location.search), [location.search]);

  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<{ status?: DpaeStatus; urgency?: DpaeUrgency }>(initialFilters);
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [selectedDpaeId, setSelectedDpaeId] = useState<number | null>(null);

  const columns = useDpaeColumns();
  const { dpaeList, isLoading } = useDpaeList(filters);

  // Deep-link support: ?dpaeId=123 in the URL opens the modal on that DPAE.
  // Used by the rejection-notification email and the in-app bell click.
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const raw = params.get('dpaeId');
    if (!raw) return;
    const id = Number(raw);
    if (!Number.isFinite(id) || id <= 0) return;
    setSelectedDpaeId(id);
    // Strip the param so back/forward doesn't keep re-opening the modal.
    params.delete('dpaeId');
    const newSearch = params.toString();
    history.replace({ search: newSearch ? `?${newSearch}` : '' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setFilters(initialFilters);
  }, [initialFilters]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (filters.status) params.set('status', filters.status);
    if (filters.urgency) params.set('urgency', filters.urgency);
    const query = params.toString();
    const newSearch = query ? `?${query}` : '';
    if (location.search !== newSearch) {
      history.replace({ search: newSearch });
    }
  }, [filters, history, location.search]);

  const filteredList = useMemo(() => {
    if (!search.trim()) return dpaeList;
    const q = search.toLowerCase();
    return dpaeList.filter((dpae) => {
      const name = `${dpae.employee?.first_name || ''} ${dpae.employee?.last_name || ''}`.toLowerCase();
      const displayName = (dpae.employee?.display_name || '').toLowerCase();
      const email = (dpae.employee?.email || '').toLowerCase();
      return name.includes(q) || displayName.includes(q) || email.includes(q);
    });
  }, [dpaeList, search]);

  const onRow = (record: DpaeListItem) => ({
    onClick: () => setSelectedDpaeId(record.id),
  });

  return (
    <TableView>
      <Header
        onFilterChange={(f) => setFilters((prev) => ({ ...prev, ...f }))}
        onSearchChange={setSearch}
        currentSearch={search}
        currentStatus={filters.status}
        currentUrgency={filters.urgency}
        onCreateDpae={() => setCreateModalVisible(true)}
      />
      <DpaeSettingsBanner />
      <Table
        dataSource={filteredList}
        columns={columns}
        rowKey="id"
        loading={isLoading}
        pagination={{
          position: ['bottomRight'],
          showSizeChanger: false,
          hideOnSinglePage: true,
        }}
        onRow={onRow}
        rowClassName="row-clickable"
      />
      <DrawerCreateDpaeManual
        visible={createModalVisible}
        onClose={() => setCreateModalVisible(false)}
      />
      <ModalDpaeDetail
        dpaeId={selectedDpaeId}
        onClose={() => setSelectedDpaeId(null)}
      />
    </TableView>
  );
};

export default DpaeList;
