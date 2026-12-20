import React, { FC, useState } from 'react';
import moment, { Moment } from 'moment';
import colors from '@/styles/colors';
import styled from 'styled-components';
import { Line } from 'react-chartjs-2';
import { Button, DatePicker, InputNumber, message } from 'antd';
import { useAccountMrr, useUpdateAccountMrr } from '../hooks';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

type AccountMrrProps = {
  accountId: string;
  className?: string;
};

const AccountMrr: FC<AccountMrrProps> = ({ accountId, className }) => {
  const defaultOpen = JSON.parse(localStorage.getItem('open_accounts_mrr') || '[]').includes(accountId);
  const [opened, setOpened] = useState(defaultOpen);
  const [dateToUpdate, setDateToUpdate] = useState<Moment | null>(moment());
  const [mrrToUpdate, setMrrToUpdate] = useState(0);

  const { accountMrr, loading } = useAccountMrr(accountId);
  const { updateAccountMrr } = useUpdateAccountMrr(accountId, () => {
    message.success('Account MRR updated!')
  });

  const onOpen = (newOpen: boolean) => {
    const openedAccounts = JSON.parse(localStorage.getItem('open_accounts_mrr') || '[]');
    localStorage.setItem(
      'open_accounts_mrr',
      JSON.stringify(newOpen ? [...openedAccounts, accountId] : openedAccounts.filter((a: string) => a !== accountId)),
    );
    setOpened(newOpen);
  };

  const onUpdateAccountMrr = () => {
    if (dateToUpdate && mrrToUpdate) {
      updateAccountMrr({
        date: dateToUpdate.format('YYYY-MM'),
        amount: mrrToUpdate * 100,
      })
    }
  }

  if (loading) {
    return null;
  }

  return (
    <div className={className}>
      <button
        className="title-wrapper"
        type="button"
        style={{ marginBottom: opened ? 15 : 0 }}
        onClick={() => onOpen(!opened)}
      >
        <h3>Account MRR</h3>
        <div onClick={(e) => e.stopPropagation()} className={'edit-mrr-wrapper'}>
          <Button type={'text'} size={'small'} onClick={onUpdateAccountMrr}>
            Edit
          </Button>
          <InputNumber
            placeholder={'MRR'}
            size={'small'}
            min={0}
            value={mrrToUpdate}
            onChange={(value) => setMrrToUpdate(value)}
          />
          <DatePicker
            disabledDate={(current) =>
              current.isBefore(moment(accountMrr[0].date)) ||
              current.isAfter(moment(accountMrr[accountMrr.length - 1].date).endOf('month'))
            }
            placeholder={'Month'}
            size={'small'}
            picker={'month'}
            format={'MMMM YYYY'}
            value={dateToUpdate}
            allowClear={false}
            onChange={(date) => setDateToUpdate(date)}
          />
        </div>
        <span className="icon">
          <i className={opened ? 'icon-angle-up' : 'icon-angle-down'} />
        </span>
      </button>
      {opened && (
        <div className={'chart-wrapper'}>
          <Line
            data={{
              labels: accountMrr.map((m) => m.date),
              datasets: [
                {
                  label: '',
                  data: accountMrr.map((m) => m.amount / 100),
                  borderWidth: 2,
                  backgroundColor: '#00A651',
                  borderColor: '#00A651',
                  fill: false,
                  stepped: true,
                  pointRadius: 3,
                  pointHoverRadius: 5,
                },
              ],
            }}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              scales: {
                x: {
                  grid: {
                    drawOnChartArea: false,
                  },
                },
                y: {
                  ticks: {
                    maxTicksLimit: 6,
                  },
                },
              },
              plugins: {
                legend: {
                  display: false,
                },
                tooltip: {
                  callbacks: {
                    label: (item) => `${item.formattedValue} €`,
                  },
                },
              },
            }}
          />
        </div>
      )}
    </div>
  );
};

const AccountMrrStyled = styled(AccountMrr)`
  background: white;
  margin-bottom: 20px;
  border-radius: 5px;
  padding: 20px;

  .title-wrapper {
    display: flex;
    align-items: center;
    width: 100%;
    cursor: pointer;
    padding: 0;

    h3 {
      font-weight: bold;
      color: ${colors.green};
      margin: 0 auto 0 0;
    }
    
    .edit-mrr-wrapper {
      margin-right: 20px;
      display: flex;
      gap: 10px;

      .ant-btn {
        color: ${colors.green} !important;:
      }
      
      .ant-picker-small {
        width: 150px;
      }

      .ant-input-number {
        width: 60px;

        .ant-input-number-handler-wrap {
          display: none;
        }
      }
    }
  }

  .chart-wrapper {
    height: 400px;
  }
`;

export default AccountMrrStyled;
