import TableView from '@/layouts/TableView';
import DrawerShortcut from '@/pages/app/components/drawers/Shorcut';
import AppContext from '@/pages/app/context';
import { IShortcut } from '@/types/shortcut.model';
import { message, Modal, Table } from 'antd';
import axios from 'axios';
import moment from 'moment';
import 'moment-timezone';
import React, { useContext, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Header from './components/Header';
import { useScheduleShortcutTable } from './hooks';
import { useAppState } from '@/hooks/use-app-state';

moment.tz.setDefault('Atlantic/Reykjavik');

interface Props {
  className?: string;
}

const Shortcuts: React.FC<Props> = ({ className }) => {
  const { dispatch } = useContext(AppContext);
  const { loadingShortcuts, shortcuts } = useAppState();
  const shortcutsRef = useRef(shortcuts);
  shortcutsRef.current = shortcuts;
  const { t } = useTranslation(undefined, { useSuspense: false });
  const [filteredShortcuts, setFilteredShortcuts] = useState<IShortcut[]>([]);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [activeShortcut, setActiveShortcut] = useState<IShortcut | null>(null);

  useEffect(() => {
    const filteredShortcuts = shortcuts?.filter((shortcut: any) => {
      return Object.keys(shortcut).some((key) => {
        if (key === 'background') {
          return false;
        }
        if (typeof shortcut[key] === 'string') {
          return shortcut[key].toLowerCase().includes(searchTerm.toLowerCase());
        } else {
          return false;
        }
      });
    });
    setFilteredShortcuts(filteredShortcuts);
  }, [shortcuts, searchTerm]);

  const onWantToDelete = (shortcutId: string) => {
    Modal.confirm({
      title: t('GLOBAL.DELETION'),
      icon: null,
      content: t('SHORTCUTS.MODAL_DELETE_SHORTCUT.CONTENT'),
      cancelText: t('GLOBAL.CANCEL'),
      okText: t('GLOBAL.REMOVE'),
      okType: 'danger',
      onOk: () => {
        onDelete(shortcutId);
      },
      onCancel: () => {},
    });
  };

  const onDelete = (shortcutId: string) => {
    const shortcutsCopy = [...shortcutsRef.current];
    const index = shortcutsCopy.findIndex((shortcut) => shortcut.id === shortcutId);

    if (~index) {
      const shortcutsResult = [...shortcutsCopy];
      shortcutsResult.splice(index, 1);
      dispatch({
        type: 'SET_SHORTCUTS',
        payload: shortcutsResult,
      });
    }

    axios.delete(`${process.env.REACT_APP_API_URL}/v3/shortcuts/${shortcutId}`).catch((error) => {
      if (~index) {
        console.error(error);
        message.error(t('SHORTCUTS.MODAL_DELETE_SHORTCUT.MESSAGE_ERROR'));
        if (shortcutsCopy) {
          dispatch({
            type: 'SET_SHORTCUTS',
            payload: shortcutsCopy,
          });
        }
      }
    });
  };

  const onSearchChange = (e: React.ChangeEvent) => {
    const value = (e.target as HTMLInputElement).value;
    setSearchTerm(value);
  };

  const onSave = (result: IShortcut) => {
    const shortcutsCopy = [...shortcutsRef.current];
    const index = shortcutsCopy.findIndex((shortcut) => shortcut.id === result.id);

    if (~index) {
      // Update existing shortcut while preserving order
      shortcutsCopy[index] = result;
    } else {
      // Append new shortcut to the end
      shortcutsCopy.push(result);
    }

    dispatch({
      type: 'SET_SHORTCUTS',
      payload: shortcutsCopy,
    });

    setActiveShortcut(null);
  };

  const { columns } = useScheduleShortcutTable((shortcut) => setActiveShortcut(shortcut), onWantToDelete);

  return (
    <React.Fragment>
      <h2>{t('GLOBAL.SHORTCUTS')}</h2>
      <div style={{ backgroundColor: 'white', padding: 25, borderRadius: 10, marginTop: 25 }}>
        <TableView>
          <Header disabled={false} onSearchChange={onSearchChange} onCreate={() => setActiveShortcut({})} />
          <Table
            className={className}
            loading={loadingShortcuts}
            dataSource={filteredShortcuts}
            columns={columns}
            rowKey="id"
            pagination={false}
          />
        </TableView>
        <DrawerShortcut
          shortcut={activeShortcut}
          visible={!!activeShortcut}
          onClose={() => setActiveShortcut(null)}
          onSave={onSave}
        />
      </div>
    </React.Fragment>
  );
};

export default Shortcuts;
