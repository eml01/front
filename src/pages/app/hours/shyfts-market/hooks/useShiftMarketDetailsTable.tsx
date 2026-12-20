import Icon from '@/components/icon/Icon';
import { useAppState } from '@/hooks/use-app-state';
import DisplayNameColumn from '@/pages/app/components/DisplayNameColumn';
import StartReview from '@/pages/app/components/StartReview';
import Tag from '@/pages/app/components/Tag';
import colors from '@/styles/colors';
import { FeatureSlug } from '@/types/feature-slugs.generated';
import { IShift } from '@/types/shift.model';
import { IUser } from '@/types/user.model';
import { hasFeature, isNullOrUndefined } from '@/utils';
import { CheckSquareFilled, CloseOutlined, CloseSquareFilled } from '@ant-design/icons';
import { Checkbox, Space, Tooltip } from 'antd';
import moment from 'moment/moment';
import { default as React, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IShyftMarketDetail } from '../components/ModalDetail';

export const useShiftMarketDetailsTable = (
  shiftDetail: IShyftMarketDetail | null,
  onWantAssign: (user: IUser) => void,
  onWantToRefuse: (user: IUser) => void,
) => {
  const [columns, setColumns] = useState<any[]>([]);
  const [plannedColumns, setPlannedColumns] = useState<any[]>([]);
  const { i18n, t } = useTranslation();
  const { activeDepartment, features, featuresContext, users } = useAppState();

  useEffect(() => {
    const columnsToAdd = [
      {
        title: t('GLOBAL.NAME'),
        dataIndex: 'displayName',
        render: (_text: string, record: IUser) => <DisplayNameColumn user={record} />,
        sorter: (a: IUser, b: IUser) => a.displayName?.localeCompare(b.displayName || ''),
      },
      {
        title: t('GLOBAL.USER_CATEGORY_SHORT'),
        dataIndex: 'categoryName',
        sorter: (a: any, b: any) => a.categoryName?.localeCompare(b.categoryName || ''),
      },
      {
        title: t('GLOBAL.COST'),
        dataIndex: 'price',
        render: (_text: string, record: IUser) => {
          return (
            <Space>
              {!isNullOrUndefined(record?.price) &&
                new Intl.NumberFormat(i18n.language, {
                  style: 'currency',
                  currency: activeDepartment?.currency || 'EUR',
                }).format(record.price || 0)}
            </Space>
          );
        },
        sorter: (a: IUser, b: IUser) => (a.price || 0) - (b.price || 0),
      },
      {
        align: 'center',
        title: t('GLOBAL.QUARTER'),
        dataIndex: ['stats', 'quarter'],
        sorter: (a: any, b: any) => (a.stats?.quarter || 0) - (b.stats?.quarter || 0),
      },
      {
        align: 'center',
        title: t('GLOBAL.WEEK'),
        dataIndex: ['stats', 'week'],
        sorter: (a: any, b: any) => (a.stats?.week || 0) - (b.stats?.week || 0),
      },
      {
        align: 'center',
        title: t('GLOBAL.SHIFTS'),
        dataIndex: ['stats', 'shifts'],
        sorter: (a: any, b: any) => (a.stats?.shifts || 0) - (b.stats?.shifts || 0),
      },
      {
        align: 'center',
        title: t('GLOBAL.COMMENT'),
        dataIndex: ['comment'],
        render: (comment: string, record: IUser) => {
          return comment ? (
            <Tooltip title={comment}>
              <Icon icon={['fas', 'comment']} style={{ cursor: 'pointer' }} color={colors.green} />
            </Tooltip>
          ) : null;
        },
      },
      ...(hasFeature(features, FeatureSlug.SKILLS)
        ? [
            {
              title: t('GLOBAL.SKILLS'),
              dataIndex: 'skills',
              render: (_text: string, record: IUser) => {
                const { recordId, skills } = record;
                return skills?.map(({ id, color, background, name }) => (
                  <Tag
                    key={`shyftMarketUser_${recordId}_${id}`}
                    size="large"
                    color={color}
                    background={background}
                    name={name}
                  />
                ));
              },
            },
          ]
        : []),
      ...(activeDepartment?.params?.ranking_enabled
        ? [
            {
              title: t('GLOBAL.RATING'),
              dataIndex: 'rates',
              render: (_text: string, record: IUser) => {
                const userData = users.find((u) => u.recordId === record.recordId);
                return <StartReview value={userData?.ranking} allowChange={false} />;
              },
            },
          ]
        : []),
      ...((shiftDetail?.count || 1) > 1
        ? [
            {
              dataIndex: 'actions',
              render: (_text: string, record: IUser) => {
                if (record.denied) {
                  return <span style={{ color: colors.red }}>{t('GLOBAL.REFUSED')}</span>;
                }
                if (record.deleted) {
                  return <span style={{ color: colors.red }}>{t('SHYFTS_MARKET.APPLICATION_DELETED')}</span>;
                }

                return (
                  <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <Checkbox value={`${record.recordId}`} />
                    <Tooltip overlay={<span>{t('GLOBAL.REFUSE')}</span>}>
                      <div
                        style={{
                          backgroundColor: colors.red,
                          display: 'flex',
                          alignItems: 'center',
                          padding: 2,
                        }}
                      >
                        <CloseOutlined
                          className="white"
                          onClick={(e) => onWantToRefuse(record)}
                          style={{ fontSize: '14px', borderRadius: 3 }}
                        />
                      </div>
                    </Tooltip>
                  </div>
                );
              },
            },
          ]
        : shiftDetail?.status == 'PENDING'
        ? [
            {
              dataIndex: 'actions',
              align: 'right',
              render: (text: any, record: IUser) => {
                if (record.denied) {
                  return <span style={{ color: colors.red }}>{t('GLOBAL.REFUSED')}</span>;
                }
                if (record.deleted) {
                  return <span style={{ color: colors.red }}>{t('SHYFTS_MARKET.APPLICATION_DELETED')}</span>;
                }
                return (
                  <>
                    <Tooltip overlay={<span>{t('GLOBAL.ASSIGN')}</span>}>
                      <CheckSquareFilled className="green" onClick={(e) => onWantAssign(record)} />
                    </Tooltip>
                    <Tooltip overlay={<span>{t('GLOBAL.REFUSE')}</span>}>
                      <CloseSquareFilled className="red" onClick={(e) => onWantToRefuse(record)} />
                    </Tooltip>
                  </>
                );
              },
            },
          ]
        : []),
    ];

    if (shiftDetail?.showDimona) {
      columnsToAdd.splice(4, 0, {
        align: 'center',
        title: 'Dimona',
        dataIndex: ['stats', 'dimona'],
        sorter: (a: any, b: any) => (a.stats?.dimona || 0) - (b.stats?.dimona || 0),
      });
    }

    setColumns(columnsToAdd);
  }, [shiftDetail, activeDepartment, features]);

  useEffect(() => {
    setPlannedColumns([
      {
        title: t('GLOBAL.NAME'),
        dataIndex: 'displayName',
        render: (_text: string, record: IShift) => {
          const user = users.find((user) => user.recordId == record.userRecordId);
          return user ? (
            <>
              {user.displayName} {record.homeworking && <i className="icon-home" />}
            </>
          ) : null;
        },
      },
      {
        title: t('GLOBAL.START'),
        dataIndex: 'start',
        render: (_text: string, record: IShift) => {
          return <>{moment.unix(record.start!).format('HH:mm')}</>;
        },
      },
      {
        title: t('GLOBAL.END'),
        dataIndex: 'end',
        render: (_text: string, record: IShift) => {
          return <>{moment.unix(record.end!).format('HH:mm')}</>;
        },
      },
      ...(hasFeature(features, FeatureSlug.SECTIONS)
        ? [
            {
              title: t('GLOBAL.SECTION'),
              dataIndex: 'section',
              render: (_text: string, record: IShift) => {
                if (!record.section) return;
                return (
                  <Tag
                    key={`shift_${record.id}_${record.section.id}`}
                    size="large"
                    color={record.section.color}
                    background={record.section.background}
                    name={record.section.name}
                  />
                );
              },
            },
          ]
        : []),
      ...(hasFeature(features, FeatureSlug.SKILLS)
        ? [
            {
              title: t('GLOBAL.SKILLS'),
              dataIndex: 'skills',
              render: (_text: string, record: IShift) => {
                if (!record.skills || record.skills.length == 0) return;
                return record.skills.map((skill) => (
                  <Tag
                    key={`shift_${record.id}_${skill.id}`}
                    size="large"
                    color={skill.color}
                    background={skill.background}
                    name={skill.name}
                  />
                ));
              },
            },
          ]
        : []),
      ...(hasFeature(features, FeatureSlug.ATTRIBUTES)
        ? [
            {
              title: t('GLOBAL.ATTRIBUTES'),
              dataIndex: 'attributes',
              render: (_text: string, record: IShift) => {
                if (!record.attributes || record.attributes.length == 0) return;
                return record.attributes.map((attribute) => (
                  <Tag
                    key={`shift_${record.id}_${attribute.id}`}
                    size="large"
                    color={attribute.color}
                    background={attribute.background}
                    name={attribute.name}
                  />
                ));
              },
            },
          ]
        : []),
    ]);
  }, [users]);

  return { columns, plannedColumns };
};
