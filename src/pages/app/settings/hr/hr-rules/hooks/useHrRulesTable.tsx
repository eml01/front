import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IHrRule } from '@/types/hr-rule.model';
import { getContrast, WEEKDAYS } from '@/utils';
import { MenuOutlined } from '@ant-design/icons';
import { useAppState } from '@/hooks/use-app-state';
import { SortableHandle } from 'react-sortable-hoc';
import { Button, Checkbox, Popconfirm, Tooltip } from 'antd';

const DragHandle = SortableHandle(() => <MenuOutlined style={{ cursor: 'pointer', color: '#999' }} />);

export const useHrRulesTable = (
  rules: IHrRule[],
  hrPartners: any[],
  onChangeActiveRule: (rule: IHrRule) => void,
  onDeleteRule: (rule: IHrRule) => void,
) => {
  const [columns, setColumns] = useState<any[]>([]);
  const { t } = useTranslation();
  const { userCategories } = useAppState();

  useEffect(() => {
    setColumns([
      {
        title: '',
        dataIndex: 'sort',
        width: 30,
        className: 'drag-visible',
        render: () => <DragHandle />,
      },
      {
        title: '#',
        render: (text: string, record: IHrRule) => {
          const index = rules.findIndex((rule) => rule.id == record.id);
          return `${index + 1}`;
        },
      },
      {
        title: t('GLOBAL.CODE'),
        dataIndex: 'hr_timesheet_code_id',
        render: (text: string, record: IHrRule) => {
          const codes = hrPartners.reduce((acc, obj) => acc.concat(obj.codes), []);
          const found = codes.find((code: any) => code.id == record.hr_timesheet_code_id);

          return found ? (
            <Tooltip overlay={<span>{found.name}</span>}>
              <span>{found.code}</span>
            </Tooltip>
          ) : null;
        },
      },
      {
        title: t('GLOBAL.TYPE'),
        dataIndex: 'type',
        render: (text: string, record: IHrRule) => {
          return t(`HR.RULES.TIMESHEET_TYPES.${record.type.toUpperCase()}`);
        },
      },
      {
        title: t('GLOBAL.STATUS'),
        dataIndex: 'statuses',
        width: 250,
        render: (text: string, record: IHrRule) => {
          if (!userCategories) return;

          if (record.statuses.length == 0) {
            return t('GLOBAL.ALL_STATUSES');
          }

          return (
            <div style={{ display: 'flex', flexWrap: 'wrap', columnGap: 15, rowGap: 5 }}>
              {record.statuses.map((status: string) => {
                const found = userCategories.find((category) => category.id == status);
                if (found) {
                  return (
                    <span
                      style={{
                        backgroundColor: found.background !== '#FFFFFF' ? found.background : '#c8c8c8',
                        color: getContrast(found.background as any),
                        padding: '2px 10px',
                        borderRadius: 50,
                      }}
                    >
                      {found.name}
                    </span>
                  );
                }
              })}
            </div>
          );
        },
      },
      {
        title: t('GLOBAL.HOURS'),
        dataIndex: 'hours',
        render: (text: string, record: IHrRule) => {
          return (
            <div style={{ display: 'flex' }}>
              <span className="hour-container">{record.start_time}</span>
              <i className="icon-up-big" style={{ transform: 'rotate(90deg)' }} />
              <span className="hour-container" style={{ marginLeft: 3 }}>
                {record.end_time}
              </span>
            </div>
          );
        },
      },
      {
        title: t('GLOBAL.DAY(S)'),
        width: 125,
        dataIndex: 'days',
        render: (text: string, record: IHrRule) => {
          if (record.days.length == 7) {
            return t('GLOBAL.EVERYDAY');
          }
          return (
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {record.days.map((day: string) => (
                <span>{t(`GLOBAL.${WEEKDAYS[Number(day)].toUpperCase()}`)}</span>
              ))}
            </div>
          );
        },
      },
      {
        title: t('HR.RULES.OVERHOURS'),
        dataIndex: 'overhours',
        render: (text: string, record: IHrRule) => {
          if (!record.overhours_direction || !record.overhours_type) return;

          return (
            <span>
              {t(`GLOBAL.${record.overhours_direction.toUpperCase()}`)}{' '}
              {t(`HR.RULES.OVERHOURS_TYPES.${record.overhours_type.toUpperCase()}`).toLowerCase()}
            </span>
          );
        },
      },
      {
        title: t('GLOBAL.DETAILS'),
        width: 200,
        dataIndex: 'details',
        render: (text: string, record: IHrRule) => {
          return (
            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              {record.holiday ? (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>{t('GLOBAL.HOLIDAY')}</span>
                  <Checkbox disabled checked={record.holiday} />
                </div>
              ) : null}
              {record.add_default_code ? (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>{t('HR.RULES.ADD_DEFAULT')}</span>
                  <Checkbox disabled checked={record.add_default_code} />
                </div>
              ) : null}
              {record.override_default_code ? (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>{t('HR.RULES.OVERRIDE_DEFAULT')}</span>
                  <Checkbox disabled checked={record.override_default_code} />
                </div>
              ) : null}
              {record.subtract_default_code ? (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>{t('HR.RULES.SUBTRACT_DEFAULT')}</span>
                  <Checkbox disabled checked={record.subtract_default_code} />
                </div>
              ) : null}
              {record.overnight ? (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>{t('HR.RULES.OVERNIGHT')}</span>
                  <Checkbox disabled checked={record.overnight} />
                </div>
              ) : null}
              {record.regime ? (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>{t(`CONTRACTS.REGIME_TYPES.${record.regime}`)}</span>
                  <Checkbox disabled checked />
                </div>
              ) : null}
              {record.stop ? (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Stop</span>
                  <Checkbox disabled checked={record.stop} />
                </div>
              ) : null}
            </div>
          );
        },
      },
      {
        title: t('GLOBAL.ACTIONS'),
        dataIndex: 'actions',
        render: (text: string, record: IHrRule) => {
          return (
            <div style={{ display: 'flex', gap: 10 }}>
              <Tooltip overlay={<span>{t('GLOBAL.EDIT')}</span>} placement="bottom">
                <Button type="primary" onClick={() => onChangeActiveRule(record)}>
                  <i className="icon-edit" />
                </Button>
              </Tooltip>
              <Popconfirm
                title={t('GLOBAL.ARE_YOU_SURE?')}
                okText={t('GLOBAL.YES')}
                cancelText={t('GLOBAL.NO')}
                onConfirm={() => onDeleteRule(record)}
              >
                <Tooltip overlay={<span>{t('GLOBAL.DELETE')}</span>} placement="bottom">
                  <Button type="primary" danger>
                    <i className="icon-trash-empty" />
                  </Button>
                </Tooltip>
              </Popconfirm>
            </div>
          );
        },
      },
    ]);
  }, [userCategories, rules, hrPartners]);

  return { columns };
};
