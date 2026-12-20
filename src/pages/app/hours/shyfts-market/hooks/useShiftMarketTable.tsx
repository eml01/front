import React, { useEffect, useState } from 'react';
import moment from 'moment/moment';
import colors from '@/styles/colors';
import Tag from '@/pages/app/components/Tag';
import { Button, Space } from 'antd';
import { useTranslation } from 'react-i18next';
import { IShyftMarket } from '@/pages/app/hours/shyfts-market';
import { minutesToHoursAndOrMinutes } from '@/utils';

const COLORS = {
  SUCCESS: '#00A65150',
  PENDING: '#ED6E5D90',
  ENDED: '#00000090',
  DELETED: '#00000090',
};

export const useShiftMarketTable = (onChangeSelectShift: (shift: IShyftMarket | null) => void) => {
  const [columns, setColumns] = useState<any[]>([]);
  const { t } = useTranslation();

  useEffect(() => {
    setColumns([
      {
        title: t('GLOBAL.DAY'),
        dataIndex: 'day',
        render: (_text: string, record: IShyftMarket) => {
          const { start } = record;
          return <span style={{ textTransform: 'capitalize' }}>{moment.unix(start).format('dddd')}</span>;
        },
      },
      {
        title: t('GLOBAL.SHIFTS'),
        dataIndex: 'count',
      },
      {
        title: t('GLOBAL.DATE'),
        dataIndex: 'date',
        render: (_text: string, record: IShyftMarket) => {
          return moment.unix(record.start).format('L');
        },
        sorter: (a: IShyftMarket, b: IShyftMarket) => b?.start - a?.start,
      },
      {
        title: t('GLOBAL.HOURS'),
        dataIndex: 'date',
        render: (_text: string, record: IShyftMarket) => {
          const { start, end } = record;
          return `${moment.unix(start).format('HH:mm')} - ${moment.unix(end).format('HH:mm')}`;
        },
      },
      {
        title: t('GLOBAL.DURATION'),
        dataIndex: 'duration',
        align: 'center',
        render: (_text: string, record: IShyftMarket) => {
          const { start, end } = record;
          const duration = moment.duration(moment.unix(end!).diff(moment.unix(start!)));
          const durationAsMinutes = duration.asMinutes();
          return minutesToHoursAndOrMinutes(durationAsMinutes);
        },
      },
      {
        title: t('GLOBAL.DETAIL'),
        dataIndex: 'detail',
        render: (_text: string, record: IShyftMarket) => {
          const { id, section, skills, attributes } = record;
          const tags = [];
          if (section) {
            tags.push(section);
          }
          if (skills?.length) {
            tags.push(...skills);
          }
          if (attributes?.length) {
            tags.push(...attributes);
          }

          return (
            <div style={{ maxWidth: 400 }}>
              {tags.map(({ color, name, background }, i) => (
                <Tag
                  key={`shyftMarketDetail_${id}_${i}`}
                  size="large"
                  color={color}
                  background={background}
                  name={name}
                />
              ))}
            </div>
          );
        },
      },
      {
        title: t('GLOBAL.APPLICANTS'),
        align: 'center',
        dataIndex: 'applicants',
        sorter: (a: IShyftMarket, b: IShyftMarket) => b?.applicants - a?.applicants,
      },
      {
        title: t('GLOBAL.LAST_APPLICANT'),
        dataIndex: 'lastApplicant',
        align: 'center',
        render: (_text: string, record: IShyftMarket) => {
          const { last_applicant } = record;
          if (last_applicant) {
            return moment.unix(last_applicant).format('L HH:mm');
          }
        },
        sorter: (a: IShyftMarket, b: IShyftMarket) => b?.last_applicant - a?.last_applicant,
      },
      {
        align: 'center',
        title: t('GLOBAL.STATUS'),
        dataIndex: 'status',
        render: (text: any, record: IShyftMarket) => {
          return (
            <Tag background={COLORS[record.status]} color="#ffffff" name={t(`SHYFTS_MARKET.STATUS.${record.status}`)} />
          );
        },
      },
      {
        dataIndex: 'actions',
        align: 'right',
        render: (text: any, record: IShyftMarket) => {
          if (record.status === 'PENDING') {
            if (record.applicants == 0) {
              return (
                <Space>
                  <Button disabled type="primary" onClick={() => onChangeSelectShift(record)}>
                    {t('GLOBAL.TREAT')}
                  </Button>
                </Space>
              );
            }

            return (
              <Space>
                <Button
                  type="primary"
                  onClick={() => onChangeSelectShift(record)}
                  style={{
                    backgroundColor: record.requestHasPending ? colors.green : colors.orange,
                    borderColor: record.requestHasPending ? colors.green : colors.orange,
                  }}
                >
                  {t('GLOBAL.TREAT')}
                </Button>
              </Space>
            );
          }

          return (
            <Space>
              <Button disabled={record.applicants == 0} type="ghost" onClick={() => onChangeSelectShift(record)}>
                <i className="icon-eye" />
              </Button>
            </Space>
          );
        },
      },
    ]);
  }, []);

  return { columns };
};
