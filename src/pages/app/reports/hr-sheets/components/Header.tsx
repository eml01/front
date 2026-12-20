import { useAppState } from '@/hooks/use-app-state';
import { transmitsPayroll } from '@/pages/app/payroll/levels';
import { IUser } from '@/types/user.model';
import { getSessionArray } from '@/utils';
import { Button, DatePicker, Select, Space } from 'antd';
import moment, { Moment } from 'moment';
import 'moment-timezone';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { IHrSheet } from '..';
moment.tz.setDefault('Atlantic/Reykjavik');

const SELECTED_USER_IDS_KEY = 'hr-sheets:selected-user-ids';
const SELECTED_STATUS_IDS_KEY = 'hr-sheets:selected-status-ids';

interface Props {
  className?: string;
  datePickerValue: Moment;
  setDatePickerValue: React.Dispatch<React.SetStateAction<Moment>>;
  onWantToExportTimesheets: () => void;
  isExportingTimesheets: boolean;
  allSelected: boolean;
  selectAll: (selected: boolean) => void;
  onValidate: () => void;
  onInvalidate: () => void;
  validating: boolean;
  dataSource: IHrSheet[];
  loadingUsers: boolean;
  users: IUser[];
  setHrSheets: React.Dispatch<React.SetStateAction<IHrSheet[]>>;
  allHrSheets: IHrSheet[];
}

const Header: React.FC<Props> = ({
  className,
  datePickerValue,
  setDatePickerValue,
  onWantToExportTimesheets,
  isExportingTimesheets,
  allSelected,
  selectAll,
  onValidate,
  onInvalidate,
  validating,
  dataSource,
  loadingUsers,
  users,
  setHrSheets,
  allHrSheets,
}) => {
  const { t } = useTranslation(undefined, { useSuspense: true });
  const { userCategories, activeSection, activeDepartment } = useAppState();

  const [otherUsers, setOtherUsers] = useState<any[]>([]);
  const [usersList, setUsersList] = useState<any[]>([]);
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>(() => getSessionArray(SELECTED_USER_IDS_KEY));
  const [status, setStatus] = useState<string[]>(() => getSessionArray(SELECTED_STATUS_IDS_KEY));

  useEffect(() => {
    setOtherUsers(dataSource.map((element) => ({ displayName: element.displayName, recordId: element.recordId })));
  }, [dataSource]);

  useEffect(() => {
    const mergedArray = [...users, ...otherUsers];
    const uniqueArray = Array.from(new Map(mergedArray.map((item) => [item.recordId, item])).values());
    setUsersList(uniqueArray);
  }, [otherUsers]);

  useEffect(() => {
    let filteredHrSheets = allHrSheets;

    if(status.length) {
      filteredHrSheets = filteredHrSheets.filter((hrSheet) => status.includes(hrSheet?.status?.id ?? ''));
    }

    if(selectedUserIds.length) {
      filteredHrSheets = filteredHrSheets.filter((hrSheet) => selectedUserIds.includes(hrSheet.recordId));
    }

    if(activeSection) {
      filteredHrSheets = filteredHrSheets.filter((sheet) => {
        const user = users.find((user) => user.recordId == sheet.recordId);
        if (!user || !user.sections) return false;

        return (user.sections as any).split(',').includes(activeSection);
      });
    }

    setHrSheets(filteredHrSheets);
  }, [status, selectedUserIds, activeSection, allHrSheets, setHrSheets, users]);

  useEffect(() => {
    sessionStorage.setItem(SELECTED_USER_IDS_KEY, JSON.stringify(selectedUserIds));
  }, [selectedUserIds]);

  useEffect(() => {
    sessionStorage.setItem(SELECTED_STATUS_IDS_KEY, JSON.stringify(status));
  }, [status]);

  return (
    <header className={className}>
      <div className="left">
        <Space>
          <DatePicker
            picker={'month'}
            className="datePicker"
            format={`MMMM YYYY`}
            suffixIcon={null}
            value={datePickerValue}
            allowClear={false}
            onChange={(e) => {
              if (e) {
                setDatePickerValue(e);
              }
            }}
          />
          <Select
            getPopupContainer={(trigger) => trigger}
            showSearch
            allowClear
            mode="multiple"
            maxTagTextLength={10}
            maxTagCount={2}
            placeholder={t('GLOBAL.USERS')}
            loading={loadingUsers}
            disabled={loadingUsers}
            value={selectedUserIds}
            onChange={(ids) => setSelectedUserIds(ids)}
            optionFilterProp={'label'}
            options={usersList?.map((user) => ({
              value: user.recordId!,
              label: user.displayName,
            }))}
            className="select-users"
          />
          <Select
            getPopupContainer={(trigger) => trigger}
            showSearch
            allowClear
            mode="multiple"
            placeholder={t('GLOBAL.STATUS')}
            value={status}
            onChange={(ids) => setStatus(ids)}
            optionFilterProp={'label'}
            options={userCategories.map((category) => ({
              value: category.id,
              label: category.name,
            }))}
            className="select-categories"
            maxTagCount={2}
            maxTagTextLength={10}
          />
        </Space>
      </div>
      <div className="right">
        <Button
          type="default"
          onClick={() => selectAll(!allSelected)}
          className="action"
          style={{ marginRight: 10 }}
        >
          {allSelected ? t('GLOBAL.UNSELECT') : t('GLOBAL.SELECT_ALL')}
        </Button>
        <Button
          loading={validating}
          type="primary"
          className="action"
          onClick={onValidate}
          style={{ marginRight: 10 }}
        >
          {t('GLOBAL.VALIDATE')}
        </Button>
        <Button
          loading={validating}
          type="primary"
          className="action"
          onClick={onInvalidate}
          style={{ marginRight: 10, backgroundColor: '#cf6363', borderColor: '#cf6363' }}
        >
          {t('GLOBAL.INVALIDATE')}
        </Button>
        {/* Generer le fichier, c'est le transmettre au secretariat social : l'endpoint
            le refuse a un preparateur, et un bouton qui repond 403 se lit comme une
            panne. Valider les fiches, juste a cote, reste son travail. */}
        {transmitsPayroll(activeDepartment) && (
          <Button onClick={onWantToExportTimesheets} loading={isExportingTimesheets} type="primary" danger>
            {t('REPORTS.HR_TIMESHEETS.GENERATE_EXPORT_FILES')}
          </Button>
        )}
      </div>
    </header>
  );
};

export default styled(Header)`
  .left {
    .ant-space {
      .ant-space-item {
        &:first-child {
          .ant-picker {
            width: 150px;
          }
        }
        .select-users,
        .select-categories {
          width: 300px;
        }
      }
    }
  }
  @media screen and (max-width: 900px) {
    flex-direction: column;
    gap: 15px;

    .left {
      .ant-space {
        width: 100%;
        .ant-space-item {
          &:first-child {
            .ant-picker {
              width: 150px;
            }
          }
          &:nth-child(2) {
            flex: 1;
          }
          .select-users {
            width: 100%;
          }
        }
      }
    }
  }
`;
