import { useAppState } from '@/hooks/use-app-state';
import Color from '@/pages/app/components/Color';
import { AlignType } from '@/types/alignType.model';
import { ISection } from '@/types/section.model';
import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import TableRowActions from '../components/TableRowActions';

type UpdateProLocation = { id: string; name: string };

export const useSectionsListTable = (
  onChangeActiveSection: (section: ISection) => void,
  onChangeShowAssign: (section: ISection) => void,
  onWantToDelete: (sectionId: string) => void,
  locations: UpdateProLocation[] = [],
) => {
  const { t } = useTranslation();
  const { activeDepartment } = useAppState();

  const columns = useMemo(
    () => [
      {
        title: t('GLOBAL.ID'),
        dataIndex: 'id',
        sorter: (a: any, b: any) => a.id.localeCompare(b.id),
      },
      {
        title: t('GLOBAL.NAME'),
        dataIndex: 'name',
        sorter: (a: any, b: any) => a.name?.localeCompare(b.name),
      },
      {
        title: t('GLOBAL.CODE'),
        dataIndex: 'shortcode',
        sorter: (a: any, b: any) => (a.shortcode || '').localeCompare(b.shortcode || ''),
        render: (text: string) => text || '-',
      },
      {
        title: t('GLOBAL.COLOR'),
        dataIndex: 'background',
        render: (text: string, record: ISection) => {
          return <Color style={{ background: record.background }} />;
        },
      },
      {
        title: t('GLOBAL.ADDRESS'),
        dataIndex: 'address',
        render: (text: string, record: ISection) => {
          return record.country ? (
            <span>{`${record.street ? record.street + ', ' : ''}${
              record.city ? record.city + ' ' + record.zip + ', ' : ''
            }${record.country}`}</span>
          ) : null;
        },
      },
      {
        title: t('GLOBAL.AY_ID'),
        dataIndex: 'ay_location_id',
        className: !activeDepartment?.ay_core ? 'hidden' : '',
      },
      {
        title: t('GLOBAL.UPDATE_PRO_ID'),
        dataIndex: 'update_pro_location_id',
        className: !activeDepartment?.up_core ? 'hidden' : '',
        render: (locationId: string) => {
          const location = locations.find((l) => l.id === locationId);
          return location ? location.name : locationId;
        },
      },
      {
        title: t('GLOBAL.ACTIONS'),
        dataIndex: 'action',
        displayName: 'actions',
        align: 'right' as AlignType,
        render: (text: string, record: ISection) => (
          <TableRowActions
            onEdit={() => onChangeActiveSection(record)}
            onDelete={() => onWantToDelete(record.id!)}
            onAssign={() => onChangeShowAssign(record)}
          />
        ),
      },
    ],
    [activeDepartment, locations, t, onChangeActiveSection, onChangeShowAssign, onWantToDelete],
  );

  return { columns };
};
