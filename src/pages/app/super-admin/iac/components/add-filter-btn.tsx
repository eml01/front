import AppContext from '@/pages/app/context';
import { Button, Dropdown, Input, Menu, MenuProps } from 'antd';
import { uniqueId } from 'lodash';
import React, { useContext, useEffect, useState } from 'react';
import styled from 'styled-components';
import { useIacFilterFieldOptions } from '../hooks/use-iac-filter-field-options';
import { IIacFilterField, IIacFilterFieldType } from '../types/iac-filter-field.types';
import { IIacNewFilterProperty } from '../types/iac-filter.types';

interface Props {
  className?: string;
  filters: IIacNewFilterProperty[];
  iacFilterFields: IIacFilterField;
  setFilters: React.Dispatch<React.SetStateAction<IIacNewFilterProperty[]>>;
}

const AddFilterButton: React.FC<Props> = ({ className, filters, iacFilterFields, setFilters }) => {
  const {
    state: { activeDepartmentId },
    dispatch,
  } = useContext(AppContext);
  const [menu, setMenu] = useState<number>(1);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState<string>('');
  const [activeFieldName, setActiveFieldName] = useState<string | null>(null);
  const [activeFieldType, setActiveFieldType] = useState<IIacFilterFieldType | null>(null);
  const [activeOption, setActiveOption] = useState<string | null>(null);
  const [activeValue, setActiveValue] = useState<string | null>(null);

  const { activeFieldOptions } = useIacFilterFieldOptions(activeFieldType);

  const [filtered, setFiltered] = useState<IIacFilterField>(iacFilterFields);

  useEffect(() => {
    if (Object.keys(iacFilterFields).length == 0) return;
    if (search == '') {
      setFiltered(iacFilterFields);
    } else {
      setFiltered(
        Object.fromEntries(
          Object.entries(iacFilterFields).filter(([key, value]: any) => key.includes(search) || value.includes(search)),
        ),
      );
    }
  }, [search, iacFilterFields]);

  const onOpenChange = (flag: boolean) => {
    setOpen(flag);
    setMenu(1);
    setSearch('');
  };

  const onResetFilters = () => {
    setFilters([]);
    localStorage.setItem('iac-filters', JSON.stringify([]));
  };

  const onFieldClick: MenuProps['onClick'] = (e) => {
    const fieldType = filtered[e.key];
    if (fieldType) {
      setActiveFieldName(e.key);
      setActiveFieldType(fieldType);
    }
    setMenu(2);
  };

  const onSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearch(value);
  };

  const fieldsMenu = (
    <Menu onClick={onFieldClick}>
      <div style={{ padding: 10 }}>
        <Input value={search} prefix={<i className="icon-search" />} onChange={onSearch} />
      </div>
      <Menu.ItemGroup className="iac-filters-menu-group">
        {Object.keys(filtered).map((field) => (
          <Menu.Item key={field}>
            <span>{field}</span>
          </Menu.Item>
        ))}
      </Menu.ItemGroup>
    </Menu>
  );

  const onOptionClick: MenuProps['onClick'] = (e) => {
    if (activeFieldName && (e.key == 'is-null' || e.key == 'is-not-null')) {
      setFilters([
        ...filters,
        {
          id: uniqueId(),
          field: activeFieldName,
          option: e.key,
          value: 'null',
        },
      ]);
      setOpen(false);
    } else {
      setMenu(3);
      setActiveOption(e.key);
    }
  };

  const optionsMenu = (
    <Menu onClick={onOptionClick}>
      {activeFieldOptions.map((option) => (
        <Menu.Item key={option}>{option}</Menu.Item>
      ))}
    </Menu>
  );

  const onValueChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setActiveValue(value);
  };

  const onPresetClick = (preset: string) => {
    if (!activeFieldName || !activeOption) return;
    const newFilters = [
      ...filters,
      {
        id: uniqueId(),
        field: activeFieldName,
        option: activeOption,
        value: preset,
      },
    ];
    setFilters(newFilters);
    localStorage.setItem('iac-filters', JSON.stringify(newFilters));
    setOpen(false);
  };

  const onConfirm = () => {
    if (!activeFieldName || !activeOption || !activeValue) return;
    const newFilters = [
      ...filters,
      {
        id: uniqueId(),
        field: activeFieldName,
        option: activeOption,
        value: activeValue,
      },
    ];
    setFilters(newFilters);
    localStorage.setItem('iac-filters', JSON.stringify(newFilters));
    setOpen(false);
  };

  const valuesMenu = (
    <Menu>
      <Menu.Item>
        <Input placeholder="Value" onChange={onValueChange} />
      </Menu.Item>
      {activeFieldType == 'date' && (
        <div className="iac-date-presets">
          <Button type="ghost" onClick={() => onPresetClick('today')}>
            Today
          </Button>
          <Button type="ghost" onClick={() => onPresetClick('this-week')}>
            This week
          </Button>
          <Button type="ghost" onClick={() => onPresetClick('this-month')}>
            This month
          </Button>
          <Button type="ghost" onClick={() => onPresetClick('this-quarter')}>
            This quarter
          </Button>
          <Button type="ghost" onClick={() => onPresetClick('this-year')}>
            This year
          </Button>
        </div>
      )}
      <Menu.Item onClick={onConfirm}>
        <Button type="primary" block>
          Confirm
        </Button>
      </Menu.Item>
    </Menu>
  );

  return (
    <div className={className}>
      <Dropdown
        overlay={menu == 1 ? fieldsMenu : menu == 2 ? optionsMenu : valuesMenu}
        trigger={['click']}
        visible={open}
        onVisibleChange={onOpenChange}
      >
        <Button type="ghost">
          {!open && <i className="icon-plus" />}
          {open ? (
            <>{menu == 1 ? 'Choose field' : menu == 2 ? activeFieldName : `${activeFieldName} ${activeOption}`}</>
          ) : (
            <span>Add filter</span>
          )}
        </Button>
      </Dropdown>
      <Button type="link" danger onClick={onResetFilters}>
        Reset filters
      </Button>
    </div>
  );
};

export default styled(AddFilterButton)`
  .date-presets {
    display: flex;
    flex-direction: column;
  }
`;
