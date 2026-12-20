import { useAppState } from '@/hooks/use-app-state';
import TableView from '@/layouts/TableView';
import AppContext from '@/pages/app/context';
import { IDayoff } from '@/types/dayoff.model';
import { handleError } from '@/utils';
import { message, Modal, Table } from 'antd';
import axios from 'axios';
import React, { useContext, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import DrawerDayoff from '../../../components/drawers/Dayoff';
import Header from './components/Header';
import { useAbsencesTable } from './hooks';

interface Props {
  className?: string;
}

const HrDayoffs: React.FC<Props> = ({ className }) => {
  const { dispatch } = useContext(AppContext);
  const { activeDepartmentId, loadingDayoffs, dayoffs, dayoffTypes } = useAppState();
  const dayoffsRef = useRef(dayoffs);
  dayoffsRef.current = dayoffs;
  const { t } = useTranslation(undefined, { useSuspense: false });
  const [filteredDayoffs, setFilteredDayoffs] = useState<IDayoff[]>([]);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [activeDayoff, setActiveDayoff] = useState<IDayoff | null>(null);
  /** Le code demande dans l'URL : la cloture y envoie pour mapper un code precis. */
  const askedCode = new URLSearchParams(useLocation().search).get('code');
  const [openedFromUrl, setOpenedFromUrl] = useState(false);

  useEffect(() => {
    const filteredDayoffs = dayoffs?.filter((dayoff: any) => {
      return Object.keys(dayoff).some((key) => {
        if (key === 'background') {
          return false;
        }
        if (typeof dayoff[key] === 'string') {
          return dayoff[key].toLowerCase().includes(searchTerm.toLowerCase());
        } else {
          return false;
        }
      });
    });
    setFilteredDayoffs(filteredDayoffs);
  }, [dayoffs, dayoffTypes, searchTerm]);

  /**
   * Le tiroir s'ouvre une seule fois sur le code demande : ensuite l'utilisateur est
   * maitre de ce qui est ouvert, et un rendu de plus ne doit pas le rouvrir.
   */
  useEffect(() => {
    if (!askedCode || openedFromUrl || !dayoffs?.length) {
      return;
    }

    const wanted = askedCode.trim().toLowerCase();
    const match = dayoffs.find((dayoff: IDayoff & { shortcode?: string }) =>
      [dayoff.shortCode, dayoff.shortcode, dayoff.name].some((value) => (value ?? '').trim().toLowerCase() === wanted),
    );

    setOpenedFromUrl(true);

    if (match) {
      setActiveDayoff(match);
    } else {
      // Un code que la liste ne porte pas : le dire plutot que d'ouvrir un tiroir vide.
      message.info(`Le code ${askedCode} ne correspond à aucune absence de cet établissement.`);
    }
  }, [askedCode, openedFromUrl, dayoffs]);

  const onWantToDelete = (dayoffId: string) => {
    Modal.confirm({
      title: t('GLOBAL.DELETION'),
      icon: null,
      content: t('DAYOFFS.MODAL_DELETE_DAYOFF_TYPE.CONTENT'),
      cancelText: t('GLOBAL.CANCEL'),
      okText: t('GLOBAL.REMOVE'),
      okType: 'danger',
      onOk: () => {
        onDelete(dayoffId);
      },
      onCancel: () => {},
    });
  };

  const onDelete = (dayoffId: string) => {
    const dayoffsCopy = [...dayoffsRef.current];
    const index = dayoffsCopy.findIndex((dayoff) => dayoff.id === dayoffId);

    if (~index) {
      const dayoffsResult = [...dayoffsCopy];
      dayoffsResult.splice(index, 1);
      dispatch({
        type: 'SET_DAYOFFS',
        payload: dayoffsResult,
      });
    }

    axios
      .delete(`${process.env.REACT_APP_API_URL}/v3/dayoffs/${dayoffId}`, {
        params: {
          departmentId: activeDepartmentId,
        },
      })
      .catch((error) => {
        if (~index) {
          console.error(error);
          message.error(t('DAYOFFS.MODAL_DELETE_DAYOFF_TYPE.MESSAGE_ERROR'));
          if (dayoffsCopy) {
            dispatch({
              type: 'SET_DAYOFFS',
              payload: dayoffsCopy,
            });
          }
        }
      });
  };

  const onSearchChange = (e: React.ChangeEvent) => {
    const value = (e.target as HTMLInputElement).value;
    setSearchTerm(value);
  };

  const onSave = (result: IDayoff) => {
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/dayoffs`, {
        params: {
          departmentId: activeDepartmentId,
        },
      })
      .then(({ data }) => {
        dispatch({
          type: 'SET_DAYOFFS',
          payload: data.dayoffs,
        });
      })
      .catch((error) => {
        handleError(error);
      });
    setActiveDayoff(null);
  };

  const { columns } = useAbsencesTable((dayOff) => setActiveDayoff(dayOff), onWantToDelete);

  return (
    <React.Fragment>
      <h2>{t('GLOBAL.ABSENCES')}</h2>
      <div
        style={{
          backgroundColor: 'white',
          padding: 25,
          borderRadius: 10,
          marginTop: 25,
        }}
      >
        <TableView>
          <Header disabled={false} onSearchChange={onSearchChange} onCreate={() => setActiveDayoff({})} />
          <Table
            className={className}
            loading={loadingDayoffs}
            dataSource={filteredDayoffs}
            columns={columns}
            rowKey="id"
            pagination={false}
          />
        </TableView>
        <DrawerDayoff
          dayoff={activeDayoff}
          visible={!!activeDayoff}
          onClose={() => setActiveDayoff(null)}
          onSave={onSave}
        />
      </div>
    </React.Fragment>
  );
};

export default HrDayoffs;
