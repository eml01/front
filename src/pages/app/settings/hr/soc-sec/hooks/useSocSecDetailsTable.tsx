import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IHrCode } from '@/types/hr-code.model';

export const useSocSecDetailsTable = () => {
  const [columns, setColumns] = useState<any[]>([]);
  const { t } = useTranslation();

  useEffect(() => {
    setColumns([
      {
        title: t('GLOBAL.CODE'),
        dataIndex: 'code',
        sorter: (a: IHrCode, b: IHrCode) => a.code.localeCompare(b.code),
      },
      {
        title: t('GLOBAL.NAME'),
        dataIndex: 'name',
        sorter: (a: IHrCode, b: IHrCode) => a.name.localeCompare(b.name),
      },
    ]);
  }, []);

  return { columns };
};
