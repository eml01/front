import React, { useEffect, useState } from 'react';
import Axios from "axios";
import moment from 'moment/moment';
import colors from '@/styles/colors';
import { Form, message, Select } from 'antd';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAppState } from '@/hooks/use-app-state';
import { DIMONA_WORK_TYPES } from '@/types/dimona.model';
import { IDimona } from '@/pages/app/documents/dimona/audit';

export const useVerificationTable = () => {
  const { t } = useTranslation();
  const { activeDepartment, activeDepartmentId } = useAppState();
  const [columns, setColumns] = useState<any[]>([]);
  const [placesOfWork, setPlacesOfWork] = useState<string[]>([]);

  useEffect(() => {
    Axios.get(`${process.env.REACT_APP_API_URL}/v3/department/places-of-work`, {
      params: {
        departmentId: activeDepartmentId,
      },
    })
        .then(({ data }) => {
          setPlacesOfWork(data);
        })
        .catch((err) => {
          console.log(err);
          message.error(t('DIMONA.GET_PLACES_OF_WORK_ERROR'));
        });
  }, []);

  useEffect(() => {
    setColumns([
      {
        title: t('GLOBAL.NAME'),
        dataIndex: 'user',
        sorter: (a: IDimona, b: IDimona) => a.user.displayName.localeCompare(b.user.displayName),
        render: (text: any, record: IDimona) => {
          const { recordId, displayName } = record?.user || {};
          return recordId ? (
            <Link to={`/app/team/collaborators/${recordId}`}>{displayName}</Link>
          ) : (
            <span>{displayName}</span>
          );
        },
      },
      {
        title: t('GLOBAL.STATUS'),
        dataIndex: ['user', 'status'],
        sorter: (a: IDimona, b: IDimona) => a.user.status.localeCompare(b.user.status),
      },
      {
        title: t('GLOBAL.WORKER_TYPE'),
        dataIndex: 'workerType',
        // eslint-disable-next-line react/display-name
        render: (text: any, record: any) => {
          const { shyftId } = record;
          return (
            <Form.Item name={[shyftId]}>
              <Select style={{ width: 200 }}>
                {DIMONA_WORK_TYPES.map((workType) => {
                  const { id } = workType;
                  return (
                    <Select.Option key={`workType_${id}`} value={id!}>
                      {t(`DIMONA.WORKTYPES.${id}`)}
                    </Select.Option>
                  );
                })}
              </Select>
            </Form.Item>
          );
        },
      },
      ...(placesOfWork.length > 0
        ? [
            {
              title: <span style={{ display: 'flex', alignItems: 'center' }}>{t('DIMONA.PLACE_OF_WORK')}</span>,
              dataIndex: 'placeOfWork',
              // eslint-disable-next-line react/display-name
              render: (text: any, record: IDimona) => {
                return record.placeOfWork ? record.placeOfWork : t('DIMONA.NO_PLACE_OF_WORK');
              },
            },
          ]
        : []),
      {
        title: t('GLOBAL.START'),
        dataIndex: 'start',
        sorter: (a: IDimona, b: IDimona) => a.start > b.start,
        // eslint-disable-next-line react/display-name
        render: (text: any, record: IDimona) => {
          return moment.unix(record.start).format('L HH:mm');
        },
      },
      {
        title: t('GLOBAL.END'),
        dataIndex: 'end',
        sorter: (a: IDimona, b: IDimona) => a.end > b.end,
        // eslint-disable-next-line react/display-name
        render: (text: any, record: IDimona) => {
          return moment.unix(record.end).format('L HH:mm');
        },
      },
      {
        title: t('GLOBAL.HOURS'),
        dataIndex: 'hours',
        sorter: (a: IDimona, b: IDimona) => a.hours - b.hours,
      },
      {
        dataIndex: 'action',
        // eslint-disable-next-line react/display-name
        render: (text: any, record: IDimona) => {
          return (
            <Link
              style={{ color: colors.green }}
              to={`/app/hours/manage/${
                activeDepartment?.scheduleParams?.default_schedule_view == 'ops'
                  ? 'operational'
                  : activeDepartment?.scheduleParams?.default_schedule_view
              }/${moment.unix(record.start).startOf('week').format('YYYY-MM-DD')}`}
            >
              {t('GLOBAL.SEE_SCHEDULE')}
            </Link>
          );
        },
      },
    ]);
  }, [placesOfWork, activeDepartment]);

  return { columns };
};
