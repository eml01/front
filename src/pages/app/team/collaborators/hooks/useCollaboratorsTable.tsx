import React, { useEffect, useState } from 'react';
import colors from '@/styles/colors';
import NissWarning from '../components/NissWarning';
import StartReview from '@/pages/app/components/StartReview';
import ManagedAgencyBadges from '@/pages/app/components/ManagedAgencyBadges';
import { Avatar, Space } from 'antd';
import { IUser } from '@/types/user.model';
import { useTranslation } from 'react-i18next';
import { useAppState } from '@/hooks/use-app-state';
import { RESOURCE_TYPES } from '@/types/field.model';
import { RandstadIcon, TempoTeamIcon, UpdateProIcon } from '@/components/custom-icons';
import { getInterimProvider, getResourceTranslated, hasGroup, isTrial } from '@/utils';
import { FeatureGroup } from '@/types/feature-slugs.generated';
import { useUpdateRanking } from '../collaborator/overview/profile/hooks/use-update-ranking';

export const useCollaboratorsTable = (
  onChangeColumnFilters: (filters: Map<string, { name: string; value: boolean; resourceType?: string }>) => void,
) => {
  const [columns, setColumns] = useState<any[]>([]);
  const { t } = useTranslation();
  const { activeDepartment, activeDepartmentId, features, featuresContext, usersFields } = useAppState();
  const { updateRanking } = useUpdateRanking(() => {});

  useEffect(() => {
    const columnsToAdd: any[] = [
      {
        title: t('GLOBAL.DISPLAY_NAME'),
        dataIndex: 'displayName',
        render: (text: any, record: any) => {
          return (
            <Space>
              <Avatar src={record.picture} size={35}>
                {record.initials}
              </Avatar>
              <b style={{ display: 'flex', alignItems: 'center' }}>
                {record.displayName}{' '}
                {record.ay_sync && <i className="icon-ay_icon" style={{ color: colors.ayBrand }} />}
                {activeDepartment?.up_core && record.update_pro_sync && <UpdateProIcon width={'14px'} style={{ marginLeft: '5px' }} />}
                {record.randstad_sync && getInterimProvider(features) === 'randstad' && <RandstadIcon width={'14px'} height={'14px'} style={{ marginLeft: '5px' }} />}
                {record.randstad_sync && getInterimProvider(features) === 'tempoteam' && <TempoTeamIcon width={'14px'} height={'14px'} style={{ marginLeft: '5px' }} />}
                {record.hrPartnerConnected && <i className="icon-securex" style={{ color: colors.bluePastel }} />}
                <ManagedAgencyBadges agencies={record.managedAgencies} size={14} />
              </b>
              {!record.validNiss && <NissWarning user={record} />}
            </Space>
          );
        },
        sorter: (a: any, b: any) => a.lastname?.localeCompare(b.lastname),
      },
      {
        title: t('GLOBAL.ACCESSES'),
        dataIndex: 'role',
        render: (text: any, record: any) => {
          return <div>{t(`USERS.ROLES.${record.role?.name}`)}</div>;
        },
        sorter: (a: any, b: any) => a.role?.name?.localeCompare(b.role?.name),
      },
      {
        title: t('USERS.COLUMNS.PRIORITY_RESOURCE_SHORT'),
        dataIndex: 'prior',
        render: (text: any, record: any) => {
          return <div>{record.prior ? t('GLOBAL.YES') : t('GLOBAL.NO')}</div>;
        },
        sorter: (a: any, b: any) => (a.prior === b.prior ? 0 : a.prior ? -1 : 1),
      },
      {
        title: t('GLOBAL.USER_CATEGORY_SHORT'),
        dataIndex: 'status',
        render: (text: any, record: any) => {
          return <div>{record.category?.name}</div>;
        },
        sorter: (a: any, b: any) => a.category?.name?.localeCompare(b.category?.name),
      },
    ];

    const defaultFieldsToDisplay: { [key: string]: boolean } = {};

    columnsToAdd.splice(
      1,
      0,
      ...usersFields.map((field) => {
        if (columnsToAdd.includes(field.resourceType || '')) {
          defaultFieldsToDisplay[`field_${field.id}`] = true;
        }

        return {
          title: getResourceTranslated(field),
          key: `field_${field.id}`,
          dataIndex: `field_${field.id}`,
          // eslint-disable-next-line react/display-name
          render: (text: any, record: IUser) => {
            let value = record.fields?.find((x) => x.id === field.id)?.value;
            // niss
            if (!value && field.id == '79928') {
              return record.niss;
            }
            if (field.resourceType == RESOURCE_TYPES.EMAIL) {
              value = record.email;
            }
            if (field.resourceType == RESOURCE_TYPES.NISS) {
              value = record.niss;
            }
            return (
              <Space style={{ whiteSpace: field.resourceType === RESOURCE_TYPES.PHONE ? 'nowrap' : undefined }}>
                {value}
              </Space>
            );
          },
          sorter: (a: any, b: any) => {
            const aValue: string | undefined = a.fields?.find((x: any) => x.id === field.id)?.value;
            if (aValue) {
              const bValue: string | undefined = b.fields?.find((x: any) => x.id === field.id)?.value;
              if (bValue) {
                return aValue.localeCompare(bValue);
              } else {
                return 0;
              }
            } else {
              return -1;
            }
          },
        };
      }),
    );

    if (usersFields && usersFields.length) {
      const columnFiltersMap = new Map<string, { name: string; value: boolean; resourceType?: string }>();
      const userColumnFilters = localStorage.getItem(`userColumnFilters_${activeDepartmentId}`);
      let _columnFilters = {
        displayName: true,
        hoursInYear: true,
        hoursInTrimester: true,
        prior: true,
        status: true,
        role: true,
        ...defaultFieldsToDisplay,
      };

      if (userColumnFilters) {
        _columnFilters = JSON.parse(userColumnFilters);
      }

      columnFiltersMap.set('displayName', { name: t('GLOBAL.DISPLAY_NAME'), value: false });

      if (hasGroup(features, FeatureGroup.PLANNING)) {
        columnFiltersMap.set('hoursInYear', {
          name: t('USERS.COLUMNS.NUMBER_OF_HOURS_BOOKED_YEAR'),
          value: false,
        });
        columnFiltersMap.set('hoursInTrimester', {
          name: t('USERS.COLUMNS.NUMBER_OF_HOURS_BOOKED_QUARTER'),
          value: false,
        });
      }

      if (activeDepartment?.params?.ranking_enabled) {
        columnFiltersMap.set('ranking', { name: t('GLOBAL.RATING'), value: true });
        columnsToAdd.push({
          title: t('GLOBAL.RATING'),
          dataIndex: 'ranking',
          render: (text: any, record: any) => {
            return (
              <div onClick={(e) => e.stopPropagation()}>
                <StartReview
                  size={11}
                  defaultValue={record.ranking}
                  onUpdateScore={(score) => updateRanking({ recordId: record.recordId, ranking: score })}
                />
              </div>
            );
          },
          sorter: (a: any, b: any) => a.ranking - b.ranking,
        });
      }

      columnFiltersMap.set('prior', { name: t('GLOBAL.PRIORITY_RESOURCE'), value: false });
      columnFiltersMap.set('status', { name: t('GLOBAL.USER_CATEGORY_SHORT'), value: false });
      columnFiltersMap.set('role', { name: t('GLOBAL.ACCESS_LEVEL'), value: false });
      if (!isTrial(activeDepartment!)) {
        columnFiltersMap.set('employer_cost', { name: t('GLOBAL.EMPLOYER_COST'), value: false });
        columnFiltersMap.set('employee_cost', { name: t('GLOBAL.EMPLOYEE_COST'), value: false });
      }
      usersFields.map((field) => {
        columnFiltersMap.set(`field_${field.id}`, {
          name: field.name!,
          value: false,
          resourceType: field.resourceType,
        });
        return false;
      });

      for (const [key, value] of Object.entries(_columnFilters) as [string, boolean][]) {
        const column:
          | {
              name: string;
              value: boolean;
              resourceType?: string;
            }
          | undefined = columnFiltersMap.get(key);
        if (column) {
          column.value = value;
          columnFiltersMap.set(key, column);
        }
      }

      if (columnFiltersMap.get('employer_cost')) {
        columnsToAdd.push({
          title: t('GLOBAL.EMPLOYER_COST'),
          dataIndex: `employer_cost`,
          render: (text: any, record: IUser) => {
            return <span>{record.priceBruto}</span>;
          },
        });
      }

      if (columnFiltersMap.get('employee_cost')) {
        columnsToAdd.push({
          title: t('GLOBAL.EMPLOYEE_COST'),
          dataIndex: `employee_cost`,
          render: (text: any, record: IUser) => {
            return <span>{record.price_per_hour}</span>;
          },
        });
      }

      onChangeColumnFilters(columnFiltersMap);
    }

    setColumns(columnsToAdd);
  }, [activeDepartment, activeDepartmentId, features, usersFields]);

  return { columns };
};
