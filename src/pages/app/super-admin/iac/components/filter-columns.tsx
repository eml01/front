import AppContext from '@/pages/app/context';
import { Button, Switch } from 'antd';
import React, { useContext, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { IIacFilterField } from '../types/iac-filter-field.types';

interface Props {
  className?: string;
  iacFilterFields: IIacFilterField;
  filteredColumns: string[];
  setFilteredColumns: React.Dispatch<React.SetStateAction<string[]>>;
}

const FilterColumns: React.FC<Props> = ({ className, iacFilterFields, filteredColumns, setFilteredColumns }) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId },
    dispatch,
  } = useContext(AppContext);

  const allSelected = Object.keys(iacFilterFields).length == filteredColumns.length;

  useEffect(() => {
    localStorage.setItem('iac-columns', filteredColumns.join(','));
  }, [filteredColumns]);

  const onSwitchChange = (checked: boolean, field: string) => {
    if (!checked) {
      setFilteredColumns(filteredColumns.filter((column) => column !== field));
    } else {
      setFilteredColumns([...filteredColumns, field]);
    }
  };

  const onHandleAllColumns = () => {
    if (allSelected) {
      setFilteredColumns([]);
    } else {
      setFilteredColumns(Object.keys(iacFilterFields));
    }
  };

  return (
    <div className={className}>
      <Button block type="ghost" onClick={onHandleAllColumns} style={{ marginBottom: 10 }}>
        {allSelected ? 'Disable all columns' : 'Enable all columns'}
      </Button>
      <div style={{ maxHeight: 250, overflowY: 'auto' }}>
        {Object.keys(iacFilterFields).map((field) => (
          <div className="row" key={field}>
            <span>{field}</span>
            <Switch
              size="small"
              checked={filteredColumns.includes(field)}
              onChange={(checked) => onSwitchChange(checked, field)}
            />
          </div>
        ))}
      </div>
    </div>
  );
};

export default styled(FilterColumns)`
  .row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 2px;
    gap: 10px;
  }
`;
