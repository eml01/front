import { useAppState } from '@/hooks/use-app-state';
import { useWindowSize } from '@/hooks/use-window-size';
import TableView from '@/layouts/TableView';
import colors from '@/styles/colors';
import { roundNumber } from '@/utils';
import { Button, Empty, Form, InputNumber, Modal, Spin, Table, Tooltip } from 'antd';
import { useForm } from 'antd/es/form/Form';
import axios from 'axios';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';
import FrenchLeaveCounters from '@/pages/app/reports/pay-france/components/FrenchLeaveCounters';
import { FrenchLeaveLedger } from '@/pages/app/reports/pay-france/useFrenchLeaveLedger';
import { useGetAbsenceStats, useLeavesTable } from './hooks';
import { AbsenceStatDetail } from './types';

interface Props {
  className?: string;
  recordId?: string;
  departmentId?: string;
  /** Read by the dashboard, which needs it to decide whether this card exists at all. */
  ledger: FrenchLeaveLedger;
}

const Leaves: React.FC<Props> = ({ className, departmentId, recordId, ledger }) => {
  const { t } = useTranslation();
  const { windowSize } = useWindowSize();

  const [form] = useForm();
  const [isSaving, setIsSaving] = useState(false);
  const [formHasChanged, setFormHasChanged] = useState(false);
  const [modalDayoffDetailsVisible, setModalDayoffDetailsVisible] = useState(false);
  const [dayoffDetails, setDayoffDetails] = useState<IDayoffDetails[]>([]);

  const { absenceStats, isLoading, refetch } = useGetAbsenceStats(recordId!);

  // Where the payroll ledger holds the congés payés, the legal leave counter below is not the
  // right any more: the ledger shows it above, and showing both answered the same question twice
  // with two different figures. The other counters (public holidays, RTT, recovery, extra-legal,
  // custom) are not in the ledger and stay. The total and current balance include the congés
  // payés, so they are hidden with it. Nothing is shown until the ledger has answered, so the
  // legal leave row does not appear and vanish on every French profile.
  const { french, loading: ledgerLoading, balance: ledgerBalance, tracked: ledgerOwnsLeave } = ledger;
  const showCounters = !french || !ledgerLoading;
  const hideLegalLeave = french && ledgerOwnsLeave;

  useEffect(() => {
    if (absenceStats) {
      onReset();
    }
  }, [absenceStats]);

  const onValuesChange = () => {
    setFormHasChanged(true);
  };

  const onReset = () => {
    form.setFieldsValue({
      leaves: absenceStats?.dayOffType?.reduce(
        (a, b) => ({
          ...a,
          [b.dayoffType]: {
            base_value: Number(b.base_value.toFixed(2)),
            value: absenceStats?.unit == 'HOURS' ? Number(b.value.toFixed(2)) : Number(b.value.toFixed(2)),
          },
        }),
        {},
      ),
    });
    setFormHasChanged(false);
  };

  const onFinish = (values: any) => {
    const filteredValues = Object.entries(values.leaves).map(([k, v]: [any, any]) => {
      return { dayoffType: k, value: v.base_value };
    });

    setIsSaving(true);
    axios
      .patch(
        `${process.env.REACT_APP_API_URL}/v3/users/${recordId}/absences`,
        {
          absences: { ...filteredValues },
        },
        {
          params: {
            departmentId,
          },
        },
      )
      .then(() => {
        setIsSaving(false);
        setFormHasChanged(false);
        refetch();
      })
      .catch((error) => {
        console.error(error);
        setIsSaving(false);
      });
  };

  const onDayoffDetailsClick = (detail: AbsenceStatDetail) => {
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/users/${recordId}/absences/detail`, {
        params: {
          departmentId,
          absenceId: detail.id,
        },
      })
      .then(({ data }: { data: IDayoffDetails[] }) => {
        setDayoffDetails(data);
        setModalDayoffDetailsVisible(true);
      })
      .catch((err) => {
        setModalDayoffDetailsVisible(false);
        console.log(err);
      });
  };

  const getHrFieldFromDayoffType = (dayoffType: string): string | null => {
    // Map dayoffType to hrField
    // Legal leaves: BE_CP_LEGAL, FR_CP_LEGAL, ALL_CP_LEGAL
    if (
      dayoffType.includes('CP_LEGAL') ||
      dayoffType === 'BE_CP_LEGAL' ||
      dayoffType === 'FR_CP_LEGAL' ||
      dayoffType === 'ALL_CP_LEGAL'
    ) {
      return 'legal_leaves';
    }
    // Extra legal: BE_EXTRA_LEGAL, FR_EXTRA_LEGAL, ALL_EXTRA_LEGAL
    if (
      dayoffType.includes('EXTRA_LEGAL') ||
      dayoffType === 'BE_EXTRA_LEGAL' ||
      dayoffType === 'FR_EXTRA_LEGAL' ||
      dayoffType === 'ALL_EXTRA_LEGAL'
    ) {
      return 'extra_legal_days_off';
    }
    // RTT: BE_RTT, FR_RTT, ALL_RTT
    if (dayoffType.includes('RTT') || dayoffType === 'BE_RTT' || dayoffType === 'FR_RTT' || dayoffType === 'ALL_RTT') {
      return 'rtt';
    }
    // Fériés: BE_FERIES, FR_FERIES, ALL_FERIES (sans _WORKED)
    if (
      (dayoffType === 'BE_FERIES' || dayoffType === 'FR_FERIES' || dayoffType === 'ALL_FERIES') &&
      !dayoffType.includes('_WORKED')
    ) {
      return 'feries';
    }
    return null;
  };

  const isDispoReadOnly = (dayoffType: string): boolean => {
    return dayoffType === 'BE_FERIES' || dayoffType === 'FR_FERIES' || dayoffType === 'ALL_FERIES';
  };

  const isPublicHoliday = (dayoffType: string): boolean => {
    return dayoffType === 'BE_FERIES' || dayoffType === 'FR_FERIES' || dayoffType === 'ALL_FERIES';
  };

  const onHrDetailClick = (dayoffType: string) => {
    const hrField = getHrFieldFromDayoffType(dayoffType);
    if (!hrField) {
      return;
    }

    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/users/${recordId}/absences/hr-detail`, {
        params: {
          departmentId,
          hrField,
        },
      })
      .then(({ data }: { data: IDayoffDetails[] }) => {
        setDayoffDetails(data);
        setModalDayoffDetailsVisible(true);
      })
      .catch((err) => {
        setModalDayoffDetailsVisible(false);
        console.log(err);
      });
  };

  return (
    <div className={className}>
      <ModalDayoffDetails
        data={dayoffDetails}
        visible={modalDayoffDetailsVisible}
        setVisible={setModalDayoffDetailsVisible}
      />
      <Form form={form} onFinish={onFinish} onValuesChange={onValuesChange}>
        {isLoading ? (
          <Spin spinning={true} style={{ width: '100%' }} />
        ) : (
          <div
            style={{
              display: 'flex',
              flexDirection: windowSize.innerWidth > 900 ? 'row' : 'column',
              justifyContent: 'space-around',
              gap: 25,
            }}
          >
            <div style={{ flex: 1, minWidth: 0 }}>
              <FrenchLeaveCounters balance={ledgerBalance} />
              {showCounters && (
                <>
              <header>
                <h4>{t('LEAVES.LEAVE_COUNTERS')}</h4>
                <div
                  style={{
                    width: windowSize.innerWidth > 900 ? '260px' : '100%',
                    marginTop: windowSize.innerWidth > 900 ? 0 : 15,
                  }}
                >
                  {!hideLegalLeave && (
                  <Form.Item noStyle shouldUpdate={(prevValues, curValues) => prevValues.leaves !== curValues.leaves}>
                    {(form) => {
                      const leaves = form.getFieldValue('leaves');
                      let currentBalance = 0;
                      if (leaves) {
                        delete leaves.STANDARD;
                        delete leaves.RECUP;
                        currentBalance = Object.values(leaves).reduce((a: any, b: any) => {
                          return a + b.base_value - b.value;
                        }, 0) as number;
                      }
                      return (
                        <span style={{ display: 'inline-block', marginBottom: 10 }}>
                          {t('GLOBAL.CURRENT_BALANCE')} : {absenceStats.total}
                        </span>
                      );
                    }}
                  </Form.Item>
                  )}
                  <div>
                    <span>{t('LEAVES.AVAILABLE_SHORT')}</span>
                    <span>{t('LEAVES.USED_SHORT')}</span>
                  </div>
                </div>
              </header>
              {!hideLegalLeave && (
              <div className="leave-row">
                <span style={{ color: colors.green, fontWeight: 'bold' }}>{t('GLOBAL.TOTAL')}</span>
                <div style={{ display: 'flex', width: '100%' }}>
                  <div
                    style={{
                      flex: 1,
                      display: 'flex',
                      justifyContent: windowSize.innerWidth > 900 ? 'flex-end' : 'space-between',
                    }}
                  >
                    <Form.Item noStyle>
                      <InputNumber
                        className="green-light"
                        type="number"
                        style={{
                          margin: 5,
                          width: windowSize.innerWidth > 900 ? 110 : 'auto',
                          flex: windowSize.innerWidth < 900 ? 1 : undefined,
                        }}
                        disabled={true}
                        min={0}
                        value={Number((absenceStats?.baseValueTotal ?? 0).toFixed(2))}
                        addonAfter={t(`GLOBAL.${absenceStats?.unit}_SHORT`)}
                      />
                    </Form.Item>
                    <Form.Item noStyle>
                      <InputNumber
                        className="green-light"
                        type="number"
                        style={{
                          margin: 5,
                          width: windowSize.innerWidth > 900 ? 110 : 'auto',
                          flex: windowSize.innerWidth < 900 ? 1 : undefined,
                        }}
                        disabled={true}
                        value={Number((absenceStats?.valueTotal ?? 0).toFixed(2))}
                        min={0}
                        addonAfter={t(`GLOBAL.${absenceStats?.unit}_SHORT`)}
                      />
                    </Form.Item>
                  </div>
                </div>
              </div>
              )}

              {absenceStats?.dayOffType?.map((leave, index) => {
                if (leave.display && !(hideLegalLeave && leave.dayoffType.includes('CP_LEGAL'))) {
                  const isFirstCustomLeave =
                    leave.custom &&
                    !absenceStats?.dayOffType?.slice(0, index).some((item) => item.display && item.custom);
                  const hrField = getHrFieldFromDayoffType(leave.dayoffType);
                  const detailForDayoff = absenceStats?.detail?.find((d) => d.shortcode === leave.dayoffType);
                  const onEyeClick = () => {
                    if (hrField) {
                      onHrDetailClick(leave.dayoffType);
                    } else if (detailForDayoff) {
                      onDayoffDetailsClick(detailForDayoff);
                    }
                  };

                  return (
                    <div key={leave.dayoffType} className={`leave-row ${isFirstCustomLeave ? 'custom' : ''}`}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <button
                          type="button"
                          style={{
                            cursor: hrField || detailForDayoff ? 'pointer' : 'default',
                            padding: 0,
                            background: 'none',
                            border: 'none',
                            opacity: hrField || detailForDayoff ? 1 : 0.5,
                          }}
                          onClick={onEyeClick}
                          disabled={!hrField && !detailForDayoff}
                        >
                          <Tooltip title={t('GLOBAL.DETAILS')}>
                            <i className="icon-eye" style={{ color: colors.green }} />
                          </Tooltip>
                        </button>
                        {leave.custom ? leave.name : t(`HR.COUNTER_TYPES.${leave.dayoffType}`)}
                      </span>
                      <div style={{ width: windowSize.innerWidth > 900 ? 'auto' : '100%' }}>
                        <Form.Item name={['leaves', leave.dayoffType, 'base_value']} noStyle>
                          <InputNumber
                            type="number"
                            style={{
                              margin: 5,
                              width: windowSize.innerWidth > 900 ? 110 : 'auto',
                              flex: windowSize.innerWidth < 900 ? 1 : undefined,
                            }}
                            disabled={isDispoReadOnly(leave.dayoffType)}
                            min={0}
                            parser={(value) => {
                              return parseFloat(value?.replace(',', '.').replace(/[^\d\n,.]/, '') || '');
                            }}
                            addonAfter={t(
                              leave.custom
                                ? `GLOBAL.${leave.unit == 'd' ? 'DAYS' : 'HOURS'}_SHORT`
                                : `GLOBAL.${isPublicHoliday(leave.dayoffType) ? 'DAYS' : absenceStats.unit}_SHORT`
                            )}
                          />
                        </Form.Item>
                        <Form.Item name={['leaves', leave.dayoffType, 'value']} noStyle>
                          <InputNumber
                            type="number"
                            style={{
                              margin: 5,
                              width: windowSize.innerWidth > 900 ? 110 : 'auto',
                              flex: windowSize.innerWidth < 900 ? 1 : undefined,
                            }}
                            disabled={true}
                            min={0}
                            parser={(value) => {
                              return parseFloat(value?.replace(',', '.').replace(/[^\d\n,.]/, '') || '');
                            }}
                            addonAfter={t(
                              leave.custom
                                ? `GLOBAL.${leave.unit === 'd' ? 'DAYS' : 'HOURS'}_SHORT`
                                : `GLOBAL.${isPublicHoliday(leave.dayoffType) ? 'DAYS' : absenceStats.unit}_SHORT`
                            )}
                          />
                        </Form.Item>
                      </div>
                    </div>
                  );
                }
              })}
                </>
              )}
            </div>

            <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
              <header>
                <h4>{t('LEAVES.DAYOFFS_OVERVIEW')}</h4>
              </header>
              {absenceStats && absenceStats.detail && !absenceStats.detail.find((detail) => detail.value > 0) && (
                <Empty />
              )}
              <div
                className="scrollbar-hidden"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  flex: 1,
                  maxHeight: 160,
                  overflow: 'scroll',
                  marginTop: windowSize.innerWidth > 900 ? 0 : 15,
                }}
              >
                {absenceStats?.detail && absenceStats.detail.length > 0 ? (
                  <>
                    {absenceStats?.detail.map((detail) => {
                      if (detail.value !== 0) {
                        return (
                          <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
                            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <button
                                type="button"
                                style={{ cursor: 'pointer', padding: 0, background: 'none', border: 'none' }}
                                onClick={() => onDayoffDetailsClick(detail)}
                              >
                                <Tooltip title={t('GLOBAL.DETAILS')}>
                                  <i className="icon-eye" style={{ color: colors.green }} />
                                </Tooltip>
                              </button>
                              {detail.shortcode} - {detail.name}
                            </span>
                            <div style={{ display: 'flex', alignItems: 'center' }}>
                              <span>
                                {detail.unit == 'h' ? (
                                  <>
                                    {Number(Math.abs(Number(detail?.value)).toFixed(2))} {t(`GLOBAL.HOURS`)}
                                  </>
                                ) : (
                                  <>
                                    {Number(Math.abs(Number(detail?.value)).toFixed(2))} {t(`GLOBAL.DAYS`)}
                                  </>
                                )}
                              </span>
                            </div>
                          </div>
                        );
                      }
                    })}
                  </>
                ) : (
                  <span style={{ color: colors.grey }}>{t('LEAVES.DAYOFFS_OVERVIEW_NO_DATA')}</span>
                )}
              </div>
            </div>
          </div>
        )}
        {formHasChanged && (
          <div className="actions">
            <Button type="default" className="grey" onClick={onReset} style={{ marginRight: 10 }}>
              {t('GLOBAL.CANCEL')}
            </Button>
            <Button loading={isSaving} type="primary" htmlType="submit">
              {t('GLOBAL.SAVE')}
            </Button>
          </div>
        )}
      </Form>
    </div>
  );
};

interface ModalProps {
  visible: boolean;
  setVisible: React.Dispatch<React.SetStateAction<boolean>>;
  data: IDayoffDetails[];
}

const ModalDayoffDetails: React.FC<ModalProps> = ({ data, visible, setVisible }) => {
  const { t } = useTranslation();
  const { activeDepartment } = useAppState();
  const { windowSize } = useWindowSize(); // Renamed to avoid conflict
  const history = useHistory();

  const hide = () => {
    setVisible(false);
  };

  const onShiftClick = (detail: IDayoffDetails) => {
    history.push(
      `/app/hours/manage/${
        activeDepartment?.scheduleParams?.default_schedule_view == 'ops'
          ? 'operational'
          : activeDepartment?.scheduleParams?.default_schedule_view
      }/${detail.startdate.slice(0, 10)}`,
    );
  };

  const { columns } = useLeavesTable(onShiftClick);

  return (
    <Modal
      width={windowSize.innerWidth > 900 ? 1000 : '100%'}
      visible={visible}
      footer={null}
      onCancel={hide}
      onOk={hide}
      title={t('GLOBAL.DETAILS')}
    >
      {data.length > 0 ? (
        <>
          <TableView>
            <Table dataSource={data} columns={columns} rowKey="id" pagination={false} />
          </TableView>
        </>
      ) : (
        <div style={{ textAlign: 'center' }}>
          <span>{t('GLOBAL.NO_DATA')}</span>
        </div>
      )}
    </Modal>
  );
};

export default styled(Leaves)`
  /* The dashboard card is a centred flex column, so this widget is sized to its content: with
     no absence in the overview the whole thing collapsed to some 640px in a 1370px card, which
     wrapped each leave row's two inputs one under the other. It is a card, it takes the card. */
  width: 100%;
  padding: 0 20px;

  header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;

    h4 {
      font-weight: bold;
      font-size: 1.4em;
      margin: 0;
    }
    > div {
      width: 240px;
      font-size: 1.1em;
      font-weight: bold;
      color: ${colors.green};
      > div {
        display: flex;
        justify-content: space-between;
        span {
          flex: 1;
          font-size: 0.8em;
          font-weight: normal;
        }
      }
    }
  }

  .leave-row {
    display: flex;
    width: 100%;
    justify-content: space-between;
    align-items: center;
    &.custom {
      border-top: 1px solid ${colors.greyLight};
      margin-top: 5px;
      padding-top: 5px;
    }
    .ant-input-number-group-wrapper {
      width: 110px;
    }
    .ant-input-number-input {
      text-align: center;
    }
    .green-light {
      background-color: ${colors.greenLight};
      color: ${colors.green};
    }
  }
  .actions {
    margin-top: 20px;
    display: flex;
    justify-content: end;
  }

  @media screen and (max-width: 900px) {
    header {
      flex-direction: column;
    }

    .leave-row {
      flex-direction: column;
      align-items: flex-start;

      > div {
        display: flex;
      }
    }
  }
`;

export interface IDayoffDetails {
  dayoff_type: string;
  enddate: string;
  name: string;
  shiftId: string;
  startdate: string;
}
