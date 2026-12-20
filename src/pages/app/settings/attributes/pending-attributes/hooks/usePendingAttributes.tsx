import React, { useEffect, useState } from 'react';
import moment from 'moment/moment';
import { Button, Space } from 'antd';
import { IPendingResource } from '../index';
import { useHistory } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AlignType } from '@/types/alignType.model';

export const usePendingAttributes = () => {
  const [columns, setColumns] = useState<any[]>([]);
  const { t } = useTranslation();
  const history = useHistory();

  useEffect(() => {
    setColumns([
      {
        title: t('GLOBAL.ATTRIBUTES_CATEGORY'),
        dataIndex: 'resourceName',
        sorter: (a: IPendingResource, b: IPendingResource) =>
          a?.resourceName?.localeCompare(b?.resourceName || '') || 0,
      },
      {
        title: t('GLOBAL.NAME'),
        dataIndex: 'attributeName',
        sorter: (a: IPendingResource, b: IPendingResource) =>
          a?.attributeName?.localeCompare(b?.attributeName || '') || 0,
      },
      {
        title: t('GLOBAL.DATE'),
        dataIndex: 'date',
        width: 120,
        render: (_text: string, resource: IPendingResource) => {
          return <Space>{moment.unix(resource.date!).format('L')}</Space>;
        },
        sorter: (a: IPendingResource, b: IPendingResource) => a.date! - b.date!,
      },
      {
        dataIndex: 'actions',
        displayName: 'actions',
        align: 'right' as AlignType,
        render: (_text: string, resource: IPendingResource) => (
          <Button
            type="primary"
            onClick={() =>
              history.push(
                `/app/settings/attributes/manage/${resource.resourceId}/${resource.attributeId}?pending=true`,
              )
            }
          >
            {t('GLOBAL.TREAT')}
          </Button>
        ),
      },
    ]);
  }, []);

  return { columns };
};
