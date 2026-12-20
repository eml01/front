import DrawerBonus from '@/pages/app/components/drawers/Bonus';
import colors from '@/styles/colors';
import { IUserBonus } from '@/types/bonuses/bonus.model';
import { IPaySheetAbsence, IPaySheetBonusesRow } from '@/types/pay-periods/pay-sheet.model';
import { handleError } from '@/utils';
import { Input, Modal, Table } from 'antd';
import { ColumnsType } from 'antd/es/table/interface';
import axios from 'axios';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';

interface Props {
  className?: string;
  bonusesSheet: IPaySheetAbsence | null;
  rows: IPaySheetBonusesRow[];
  rowsCopy: IPaySheetBonusesRow[];
  loading: boolean;
  format: 'h,m' | 'hhmm';
  onSearch: (e: React.ChangeEvent<HTMLInputElement>) => void;
  getBonuses: () => void;
}

const BonusesTable: React.FC<Props> = ({
  className,
  bonusesSheet,
  rows,
  rowsCopy,
  loading,
  format,
  onSearch,
  getBonuses,
}) => {
  const { t } = useTranslation();
  const [columns, setColumns] = useState<ColumnsType<IPaySheetBonusesRow>>([]);
  const [drawerBonusVisible, setDrawerBonusVisible] = useState(false);
  const [activeBonus, setActiveBonus] = useState<IUserBonus | null>(null);
  const [activeUserRecordId, setActiveUserRecordId] = useState<string | null>(null);
  const history = useHistory();

  const onUserBonusClick = (bonus: IUserBonus, recordId: string) => {
    setDrawerBonusVisible(true);
    setActiveBonus(bonus);
    setActiveUserRecordId(recordId);
  };

  const onClose = () => {
    setDrawerBonusVisible(false);
    setActiveBonus(null);
    setActiveUserRecordId(null);
  };

  // Implement the onWantToDelete function
  const onWantToDelete = async (e: React.MouseEvent, bonus: IUserBonus, recordId: string) => {
    e.stopPropagation();
    Modal.confirm({
      className: 'modal-danger',
      title: t('GLOBAL.DELETION'),
      content: t('REPORTS.PAY_PERIODS.BONUSES_TABLE.DELETE_BONUS_CONTENT'),
      okText: t('GLOBAL.DELETE'),
      okType: 'danger',
      cancelText: t('GLOBAL.CANCEL'),
      onOk: async () => {
        axios
          .delete(`${process.env.REACT_APP_API_URL}/v3/users/${recordId}/hr/bonus/${bonus.id}`)
          .then(() => {
            getBonuses();
          })
          .catch((error) => {
            handleError(error);
          });
      },
    });
  };

  useEffect(() => {
    setColumns([
      {
        key: 'name',
        className: 'user',
        title: <Input placeholder={t('GLOBAL.SEARCH')} onChange={onSearch} />,
        render(value, record, index) {
          return (
            <span
              style={{ textDecoration: 'underline' }}
              onClick={() => history.push(`/app/team/collaborators/${record.record_id}`)}
            >
              {record.name}
            </span>
          );
        },
      },
      {
        key: 'bonuses',
        align: 'center',
        title: t('GLOBAL.BONUSES'),
        className: 'bonuses-col',
        render(value, record, index) {
          return (
            <div className="bonuses-cell">
              <div className="bonuses">
                {record.bonuses.map((bonus) => (
                  <div className="bonus" onClick={() => onUserBonusClick(bonus, record.record_id)} key={bonus.id}>
                    <span>
                      {bonus.amount}€{bonus.template ? ` - ${bonus.template.name} (${bonus.template.code})` : ''}
                    </span>
                    <span>
                      <i
                        className="icon-trash-empty"
                        style={{ color: colors.red, cursor: 'pointer' }}
                        onClick={(e) => onWantToDelete(e, bonus, record.record_id)}
                      />
                    </span>
                  </div>
                ))}
              </div>
              <span
                className="plus-icon"
                title="+"
                onClick={() => {
                  setDrawerBonusVisible(true);
                  setActiveUserRecordId(record.record_id);
                }}
              >
                +
              </span>
            </div>
          );
        },
      },
    ]);
  }, [rowsCopy, bonusesSheet, format]);

  return (
    <>
      <Table className={className} columns={columns} dataSource={rows} pagination={false} loading={loading} />
      <DrawerBonus
        visible={drawerBonusVisible}
        activeUserBonus={activeBonus}
        onClose={onClose}
        recordId={activeUserRecordId}
        onSuccess={getBonuses}
      />
    </>
  );
};

export default styled(BonusesTable)`
  .group {
    border-right: 1px solid #ccc;
  }

  .user {
    border-right: 1px solid #ccc;
  }

  .ant-table-tbody {
    .ant-table-cell {
      &.user {
        background-color: #f7f7f7;
      }
    }
  }

  .bonuses-col {
    /* Optionally style the header cell for bonuses */
  }

  .bonuses-cell {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-height: 32px;

    .bonuses {
      margin-bottom: 5px;
      width: 100%;
      display: flex;
      flex-direction: column;
      gap: 5px;

      .bonus {
        width: 100%;
        padding: 5px 10px;
        border-radius: 5px;
        background-color: ${colors.greyLight};
        cursor: pointer;
        display: flex;
        justify-content: space-between;
        align-items: center;
      }
    }
  }

  .plus-icon {
    font-size: 16px;
    font-weight: bold;
    background: #f0f0f0;
    border-radius: 50%;
    width: 24px;
    height: 24px;
    line-height: 22px;
    text-align: center;
    cursor: pointer;
    transition: background 0.2s;
    border: 1px solid #e0e0e0;
    user-select: none;
  }
`;
