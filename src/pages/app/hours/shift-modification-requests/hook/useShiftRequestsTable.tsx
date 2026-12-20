import React, { useEffect, useState } from 'react';
import moment from 'moment/moment';
import DisplayNameColumn from '@/pages/app/components/DisplayNameColumn';
import { Button, Space, Tooltip } from 'antd';
import { useTranslation } from 'react-i18next';
import { useAppState } from '@/hooks/use-app-state';
import { IShiftRequest } from '@/types/shift-request.model';

export const useShiftMarketDetails = (
  displayName?: boolean,
  setShiftRequest?: React.Dispatch<React.SetStateAction<IShiftRequest | null>>,
) => {
  const [columns, setColumns] = useState<any[]>([]);
  const { t } = useTranslation();
  const { activeSection, sections } = useAppState();

  useEffect(() => {
    const columnsToAdd: any[] = [
      {
        dataIndex: 'date',
        title: t('SCHEDULE.CHANGE_REQUESTS.SHIFT_DATE'),
        render: (_text: string, shiftRequest: IShiftRequest) => {
          const { shift } = shiftRequest;

          return (
            <Space>
              <span>{moment.unix(shift!.start!).format('L')}</span>
              {!activeSection && shift?.section && typeof shift.section === 'number' && (
                <span className="section">
                  {sections.find((section) => section.id === (shift as any).section?.toString())?.name}
                </span>
              )}
            </Space>
          );
        },
        sorter: (a: IShiftRequest, b: IShiftRequest) => a.shift!.start! - b.shift!.start!,
      },
      {
        dataIndex: 'hour',
        title: t('SCHEDULE.CHANGE_REQUESTS.SHIFT_HOUR'),
        render: (_text: string, shiftRequest: IShiftRequest) => {
          const { shift } = shiftRequest;
          const { start, end } = shift!;
          return <Space>{`${moment.unix(start!).format('HH:mm')} - ${moment.unix(end!).format('HH:mm')}`}</Space>;
        },
      },
      {
        dataIndex: 'requestType',
        title: t('GLOBAL.TYPE'),
        render: (_text: string, shiftRequest: IShiftRequest) => {
          return shiftRequest.dayoffType
            ? shiftRequest.dayoffType
            : t(`SCHEDULE.CHANGE_REQUESTS.TYPES.${shiftRequest.requestType}`);
        },
      },
      {
        dataIndex: 'status',
        title: t('SCHEDULE.CHANGE_REQUESTS.REQUEST_STATUS'),
        render: (_text: string, shiftRequest: IShiftRequest) => {
          return t(`SCHEDULE.CHANGE_REQUESTS.STATUS.${shiftRequest.status}`);
        },
      },
      {
        dataIndex: 'requestDate',
        title: t('SCHEDULE.CHANGE_REQUESTS.REQUEST_DATE'),
        render: (_text: string, shiftRequest: IShiftRequest) => {
          return moment.unix(shiftRequest.created!).format('L HH:MM');
        },
        sorter: (a: IShiftRequest, b: IShiftRequest) => a.created! - b.created!,
      },
    ];

    if (displayName) {
      columnsToAdd.unshift({
        dataIndex: 'displayName',
        title: t('GLOBAL.NAME'),
        render: (_text: string, shiftRequest: IShiftRequest) => <DisplayNameColumn user={shiftRequest.shift!.user!} />,
        sorter: (a: IShiftRequest, b: IShiftRequest) =>
          a.shift?.user?.displayName?.localeCompare(b.shift?.user?.displayName || '') || 0,
      });
    }

    if (setShiftRequest) {
      columnsToAdd.push({
        dataIndex: 'actions',
        align: 'left',
        render: (_text: string, shiftRequest: IShiftRequest) => {
          return (
            <>
              {shiftRequest.files && shiftRequest.files.length > 0 && (
                <Tooltip overlay={t('SCHEDULE.CHANGE_REQUESTS.REQUEST_INCLUDES_FILES')}>
                  <i className="icon-doc-text-inv" style={{ marginRight: 5 }} />
                </Tooltip>
              )}
              {shiftRequest?.status === 'REQUEST_OPEN' || shiftRequest?.status === 'REQUEST_PENDING' ? (
                <Button type="primary" onClick={() => setShiftRequest(shiftRequest)}>
                  {t('GLOBAL.TREAT')}
                </Button>
              ) : (
                <Button type="ghost" onClick={() => setShiftRequest(shiftRequest)} style={{ alignSelf: 'end' }}>
                  <i className="icon-eye" />
                </Button>
              )}
            </>
          );
        },
      });
    }

    setColumns(columnsToAdd);
  }, [activeSection, sections, displayName, setShiftRequest]);

  return { columns };
};
