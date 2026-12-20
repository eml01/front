import TableView from '@/layouts/TableView';
import DrawerBonusTemplate from '@/pages/app/components/drawers/BonusTemplate';
import AppContext from '@/pages/app/context';
import { AlignType } from '@/types/alignType.model';
import { IBonusTemplate } from '@/types/bonuses/bonus-template.model';
import { handleError } from '@/utils';
import { message, Modal, Table } from 'antd';
import axios from 'axios';
import React, { useContext, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Header from './components/Header';
import TableRowActions from './components/TableRowActions';

interface Props {
  className?: string;
}

const HrBonusTemplates: React.FC<Props> = ({ className }) => {
  const {
    state: { activeDepartmentId, loadingBonusTemplates, bonusTemplates },
    dispatch,
  } = useContext(AppContext);
  const bonusTemplatesRef = useRef(bonusTemplates);
  bonusTemplatesRef.current = bonusTemplates;
  const { i18n, t } = useTranslation(undefined, { useSuspense: false });
  const [filteredBonusTemplates, setFilteredBonusTemplates] = useState<IBonusTemplate[]>([]);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [activeBonusTemplate, setActiveBonusTemplate] = useState<IBonusTemplate | null>(null);
  const [columns, setColumns] = useState<any[]>([]);

  useEffect(() => {
    setColumns([
      {
        title: t('GLOBAL.ID'),
        dataIndex: 'id',
        key: 'id',
        sorter: (a: any, b: any) => a.id.localeCompare(b.id),
      },
      {
        title: t('GLOBAL.NAME'),
        dataIndex: 'name',
        key: 'name',
        sorter: (a: any, b: any) => a.name?.localeCompare(b.name),
      },
      {
        title: t('GLOBAL.CODE'),
        dataIndex: 'code',
        key: 'code',
      },
      {
        title: t('GLOBAL.TYPE'),
        dataIndex: 'type',
        key: 'type',
      },
      {
        title: t('GLOBAL.ACTIONS'),
        key: 'action',
        displayName: 'actions',
        align: 'right' as AlignType,
        // eslint-disable-next-line react/display-name
        render: (text: string, record: IBonusTemplate) => (
          <TableRowActions onEdit={() => setActiveBonusTemplate(record)} onDelete={() => onWantToDelete(record)} />
        ),
      },
    ]);
  }, [bonusTemplates, i18n.language]);

  useEffect(() => {
    const filteredBonusTemplates = bonusTemplates.filter((bonusTemplate: any) => {
      return Object.keys(bonusTemplate).some((key) => {
        if (key === 'background') {
          return false;
        }
        if (typeof bonusTemplate[key] === 'string') {
          return bonusTemplate[key].toLowerCase().includes(searchTerm.toLowerCase());
        } else {
          return false;
        }
      });
    });
    setFilteredBonusTemplates(filteredBonusTemplates);
  }, [bonusTemplates, searchTerm]);

  const onWantToDelete = (bonusTemplate: IBonusTemplate) => {
    Modal.confirm({
      title: t('GLOBAL.DELETION'),
      icon: null,
      content: t('BONUS_TEMPLATES.MODAL_DELETE_BONUS_TEMPLATE.CONTENT', { name: bonusTemplate.name }),
      cancelText: t('GLOBAL.CANCEL'),
      okText: t('GLOBAL.REMOVE'),
      okType: 'danger',
      onOk: () => {
        onDelete(bonusTemplate);
      },
      onCancel: () => {},
    });
  };

  const onDelete = (bonusTemplate: IBonusTemplate) => {
    axios
      .delete(`${process.env.REACT_APP_API_URL}/v3/bonus-templates/${bonusTemplate.id}`, {
        params: {
          departmentId: activeDepartmentId,
        },
      })
      .then(() => {
        dispatch({
          type: 'SET_BONUS_TEMPLATES',
          payload: bonusTemplates.filter((b) => b.id !== bonusTemplate.id),
        });
        message.success(t('BONUS_TEMPLATES.BONUS_TEMPLATE.DELETED', { name: bonusTemplate.name }));
      })
      .catch((error) => {
        handleError(error);
      });
  };

  const onSearchChange = (e: React.ChangeEvent) => {
    const value = (e.target as HTMLInputElement).value;
    setSearchTerm(value);
  };

  const onSave = () => {
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/bonus-templates`, {
        params: {
          departmentId: activeDepartmentId,
        },
      })
      .then(({ data }) => {
        dispatch({
          type: 'SET_BONUS_TEMPLATES',
          payload: data,
        });
      })
      .catch((error) => {
        handleError(error);
      });
    setActiveBonusTemplate(null);
  };

  return (
    <React.Fragment>
      <h2>{t('GLOBAL.BONUS_TEMPLATE')}</h2>
      <div
        style={{
          backgroundColor: 'white',
          padding: 25,
          borderRadius: 10,
          marginTop: 25,
        }}
      >
        <TableView>
          <Header disabled={false} onSearchChange={onSearchChange} onCreate={() => setActiveBonusTemplate({})} />
          <Table
            className={className}
            loading={loadingBonusTemplates}
            dataSource={filteredBonusTemplates}
            columns={columns}
            rowKey="id"
            pagination={false}
          />
        </TableView>
        <DrawerBonusTemplate
          bonusTemplate={activeBonusTemplate}
          visible={!!activeBonusTemplate}
          onClose={() => setActiveBonusTemplate(null)}
          onSave={onSave}
        />
      </div>
    </React.Fragment>
  );
};

export default HrBonusTemplates;
