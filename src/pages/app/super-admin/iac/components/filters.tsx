import AuthContext from '@/context';
import Options from '@/pages/app/components/Options';
import AppContext from '@/pages/app/context';
import { handleError } from '@/utils';
import { Button, message, Popconfirm, Popover, Select } from 'antd';
import { SelectValue } from 'antd/es/select';
import axios from 'axios';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory, useParams } from 'react-router-dom';
import styled from 'styled-components';
import { useIacFilterFields } from '../hooks/use-iac-filter-fields';
import { IIacFilter, IIacNewFilterProperty } from '../types/iac-filter.types';
import AddFilterBtn from './add-filter-btn';
import FilterColumns from './filter-columns';
import ModalCreateNewFilter from './modal-create-new-filter';

interface Props {
  className?: string;
  iacFilters: IIacFilter[];
  filteredColumns: string[];
  getIacAccounts: (filters?: IIacNewFilterProperty[]) => void;
  getIacFilters: () => void;
  setFilteredColumns: React.Dispatch<React.SetStateAction<string[]>>;
}

const Filters: React.FC<Props> = ({
  className,
  iacFilters,
  filteredColumns,
  getIacAccounts,
  getIacFilters,
  setFilteredColumns,
}) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId },
    dispatch,
  } = useContext(AppContext);
  const {
    state: { userDetails, impersonate },
  } = useContext(AuthContext);
  const { filterId }: any = useParams();
  const history = useHistory();
  const searchParams = new URLSearchParams(window.location.search);
  const autoApply = searchParams.get('autoApply');

  const { iacFilterFields, loadingIacFilterFields } = useIacFilterFields();

  const [filters, setFilters] = useState<IIacNewFilterProperty[]>([]);
  const [activeFilter, setActiveFilter] = useState<string>('all');
  const [modalCreateNewFilterVisible, setModalCreateNewFilterVisible] = useState(false);

  useEffect(() => {
    if (!autoApply) return;
    onApplyFilters(localStorage.getItem('iac-filters'));
  }, [autoApply]);

  useEffect(() => {
    if (!filterId) return;
    const field = iacFilters.find((filter) => filter.id == filterId);
    if (!field) return;
    setActiveFilter(filterId);
    setFilteredColumns(field.columns);
    setFilters(field.filters);
  }, [filterId, iacFilters]);

  useEffect(() => {
    if (filterId) return;
    const savedFilters = localStorage.getItem('iac-filters');
    const savedColumns = localStorage.getItem('iac-columns');
    if (savedFilters) {
      setFilters(JSON.parse(savedFilters));
    }
    if (!savedColumns) {
      setFilteredColumns(Object.keys(iacFilterFields));
      localStorage.setItem('iac-columns', Object.keys(iacFilterFields).join(','));
    } else {
      if (!loadingIacFilterFields && savedColumns == '') {
        setFilteredColumns(Object.keys(iacFilterFields));
        localStorage.setItem('iac-columns', Object.keys(iacFilterFields).join(','));
      } else {
        if (savedColumns) {
          setFilteredColumns(savedColumns.split(','));
        }
      }
    }
  }, [loadingIacFilterFields]);

  const onFilterChange = (value: SelectValue) => {
    if (!value || value == 'all') {
      setFilteredColumns(Object.keys(iacFilterFields));
      history.push(`/app/super-admin/iac`);
      setActiveFilter('all');
      return;
    }
    setActiveFilter(value as string);
    history.push(`/app/super-admin/iac/${value}`);
    setFilters([]);
  };

  const onRemoveFilter = (filterId: string) => {
    setFilters(filters.filter((filter) => filter.id !== filterId));
    localStorage.setItem('iac-filters', JSON.stringify(filters));
  };

  const onApplyFilters = (customFilters?: any | undefined) => {
    getIacAccounts(customFilters ? JSON.parse(customFilters) : filters);
    if (!customFilters) {
      localStorage.setItem('iac-filters', JSON.stringify(filters));
    }
  };

  const onSaveFilters = () => {
    setModalCreateNewFilterVisible(true);
  };

  const onDeleteFilter = () => {
    const filter = iacFilters.find((filter) => filter.id == filterId);
    if (!filter || !userDetails) return;

    const admin = ['1', '37670'].includes(userDetails.id);
    if (impersonate && !admin) {
      message.error("Don't try to delete someone else's filter! 😡");
      return;
    }

    if (!admin && filter.main_id == '0') {
      message.error('This is a global filter, you cannot delete it!');
      return;
    }

    if (filter?.created_at) {
      axios
        .delete(`${process.env.REACT_APP_API_URL}/v3/super-admin/iac/filters/${filterId}`, {
          params: {
            departmentId: activeDepartmentId,
            filterId: filterId,
            filters,
          },
        })
        .then(({ data }) => {
          getIacFilters();
          history.push('/app/super-admin/iac');
        })
        .catch((error) => {
          handleError(error);
        });
    }
  };

  return (
    <div className={className}>
      <div className="content">
        <div className="top">
          <div className="left">
            <Select
              placeholder="All accounts"
              allowClear
              dropdownMatchSelectWidth={false}
              onChange={onFilterChange}
              value={activeFilter}
            >
              <Select.Option key="all" value="all">
                All accounts
              </Select.Option>
              {iacFilters.map((filter) => (
                <Select.Option key={filter.id} value={filter.id}>
                  {filter.name}
                </Select.Option>
              ))}
            </Select>
            {filters.length > 0 && (
              <div className="filters">
                {filters.map((filter) => (
                  <div className="filter">
                    <span>{filter.field}</span>
                    <span>{filter.option}</span>
                    {filter.value !== 'null' && <span>{filter.value}</span>}
                    {!filterId && (
                      <span className="icon" onClick={() => onRemoveFilter(filter.id)}>
                        <i className="icon-cancel" />
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
            {!filterId && <AddFilterBtn filters={filters} setFilters={setFilters} iacFilterFields={iacFilterFields} />}
          </div>
          {!filterId && (
            <div className="right">
              <Options>
                <Popover
                  placement="bottomLeft"
                  content={
                    <FilterColumns
                      iacFilterFields={iacFilterFields}
                      filteredColumns={filteredColumns}
                      setFilteredColumns={setFilteredColumns}
                    />
                  }
                >
                  <div className="option">
                    <i className="icon-toggle-on" />
                  </div>
                </Popover>
              </Options>
            </div>
          )}
        </div>
        <div className="bottom">
          {!filterId && (
            <>
              <Button type="ghost" onClick={() => onApplyFilters()}>
                Apply filters
              </Button>
              <Button type="primary" onClick={onSaveFilters}>
                Save filters
              </Button>
            </>
          )}
          {filterId && (
            <Popconfirm
              title={`Are you sure you want to delete this filter?`}
              okText="Yes"
              cancelText="No"
              onConfirm={onDeleteFilter}
            >
              <Button type="primary" danger>
                Delete filter
              </Button>
            </Popconfirm>
          )}
        </div>
      </div>
      <ModalCreateNewFilter
        filters={filters}
        modalCreateNewFilterVisible={modalCreateNewFilterVisible}
        setModalCreateNewFilterVisible={setModalCreateNewFilterVisible}
        getIacFilters={getIacFilters}
        filteredColumns={filteredColumns}
      />
    </div>
  );
};

export default styled(Filters)`
  .content {
    border: 1px solid #efefef;
    border-radius: 8px;
    display: flex;
    flex-direction: column;

    .top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 15px;
      gap: 10px;

      .left {
        display: flex;
        align-items: stretch;
        gap: 10px;
      }
    }

    .filters {
      display: flex;
      align-items: center;
      justify-content: flex-start;
      gap: 10px;

      .filter {
        display: flex;
        align-items: center;
        gap: 5px;
        background-color: #efefef;
        padding: 2px 12px;
        border-radius: 4px;
        height: 100%;

        .icon {
          cursor: pointer;
        }
      }
    }

    .bottom {
      background-color: #efefef;
      padding: 15px;
      display: flex;
      align-items: center;
      gap: 10px;
      border-bottom-left-radius: 8px;
      border-bottom-right-radius: 8px;
    }
  }
`;
