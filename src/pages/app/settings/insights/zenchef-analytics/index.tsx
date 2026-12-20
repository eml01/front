import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import {
  Alert,
  Button,
  Card,
  Col,
  DatePicker,
  Empty,
  InputNumber,
  Popconfirm,
  Row,
  Select,
  Spin,
  Statistic,
  Table,
  Tag,
  message,
} from 'antd';
import { ColumnsType } from 'antd/es/table/interface';
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';
import moment from 'moment';
import React, { useContext, useEffect, useMemo, useState } from 'react';
import { Bar, Line } from 'react-chartjs-2';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import {
  useApplyZenchefCalibration,
  useCoversAnalytics,
  useUpdateZenchefRooms,
  useZenchefCalibration,
  useZenchefRooms,
  useZenchefStatus,
} from './hooks';
import ZenchefServicesProposal from './components/ZenchefServicesProposal';
import ZenchefSetupChecklist from './components/ZenchefSetupChecklist';
import {
  ApplyCalibrationBracket,
  CoversAnalyticsDay,
  CoversAnalyticsSection,
  CoversAnalyticsService,
  CoversAnalyticsSource,
  ZenchefRoom,
} from './types';

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, Tooltip, Legend);

const { RangePicker } = DatePicker;

const Wrapper = styled.div`
  padding: 16px 24px;
  .zc-cards {
    margin-bottom: 16px;
  }
  .zc-section-title {
    font-weight: 700;
    margin: 24px 0 12px;
    font-size: 15px;
  }
  .zc-services {
    margin-top: 24px;
    padding: 16px 24px;
    background: white;
    border-radius: 8px;
  }
  .zc-setup {
    margin: 0 0 16px;
  }
  .zc-chart {
    height: 260px;
  }
`;

// Null-safe formatters: a missing value reads as an em dash, never 0.
const num = (v: number | null | undefined, digits = 0): string =>
  v === null || v === undefined ? '—' : Number(v).toFixed(digits);

const pct = (v: number | null | undefined): string =>
  v === null || v === undefined ? '—' : `${(Number(v) * 100).toFixed(1)}%`;

interface Props {
  /** Inside the Réservation de tables page: the page gives the title. */
  embedded?: boolean;
}

/** Covers analytics from the reservation tool (Zenchef): shown on Performance > Réservation de tables. */
const ZenchefAnalytics: React.FC<Props> = ({ embedded }) => {
  const { t, i18n } = useTranslation(undefined, { useSuspense: false });
  const {
    state: { activeDepartmentId },
  } = useContext(AppContext);

  const [range, setRange] = useState<[moment.Moment, moment.Moment]>([
    moment().subtract(4, 'weeks').startOf('day'),
    moment().subtract(1, 'day').startOf('day'),
  ]);
  const [weeks, setWeeks] = useState<number>(8);
  const [editableBrackets, setEditableBrackets] = useState<ApplyCalibrationBracket[]>([]);
  const [roomSections, setRoomSections] = useState<Record<number, number | null>>({});

  const start = range[0].format('YYYY-MM-DD');
  const end = range[1].format('YYYY-MM-DD');

  const { installed, historyImport, loading: statusLoading } = useZenchefStatus(activeDepartmentId);
  const enabled = Boolean(activeDepartmentId) && installed;
  const { analytics, loading } = useCoversAnalytics(start, end, enabled);
  const { calibration, loading: calibLoading } = useZenchefCalibration(weeks, enabled);
  const { applyCalibration, isSaving } = useApplyZenchefCalibration();
  const { rooms, sections: availableSections, loading: roomsLoading } = useZenchefRooms(enabled);
  const { saveRooms, isSavingRooms } = useUpdateZenchefRooms();

  const money = useMemo(() => {
    const formatter = new Intl.NumberFormat(i18n.language || 'fr', { style: 'currency', currency: 'EUR' });
    return (v: number | null | undefined): string => (v === null || v === undefined ? '—' : formatter.format(v));
  }, [i18n.language]);

  // Seed the editable brackets from the suggestion whenever it (re)loads, so the
  // manager reviews and can tweak before applying (never applied silently).
  useEffect(() => {
    if (calibration?.suggested_brackets?.length) {
      setEditableBrackets(calibration.suggested_brackets.map((b) => ({ end: b.end, staff: b.staff })));
    } else {
      setEditableBrackets([]);
    }
  }, [calibration]);

  useEffect(() => {
    const mapping: Record<number, number | null> = {};
    rooms.forEach((room: ZenchefRoom) => {
      mapping[room.zenchef_room_id] = room.section_id;
    });
    setRoomSections(mapping);
  }, [rooms]);

  const summary = analytics?.summary;
  const costsVisible = analytics?.costs_visible ?? false;

  const dayColumns: ColumnsType<CoversAnalyticsDay> = useMemo(() => {
    const columns: ColumnsType<CoversAnalyticsDay> = [
      {
        title: t('ZENCHEF.ANALYTICS.COL_DATE'),
        dataIndex: 'date',
        key: 'date',
        render: (value: string) => moment(value).format('ddd DD/MM'),
      },
      { title: t('ZENCHEF.ANALYTICS.COL_COVERS'), dataIndex: 'covers', key: 'covers', align: 'right' },
      { title: t('ZENCHEF.ANALYTICS.COL_WALK_IN'), dataIndex: 'walk_in_covers', key: 'walk_in_covers', align: 'right' },
      {
        title: t('ZENCHEF.ANALYTICS.COL_NOSHOW'),
        key: 'no_show',
        align: 'right',
        render: (_: unknown, row: CoversAnalyticsDay) =>
          row.no_show_covers === null ? '—' : `${row.no_show_covers} (${pct(row.no_show_rate)})`,
      },
      {
        title: t('ZENCHEF.ANALYTICS.COL_PLANNED_H'),
        dataIndex: 'planned_hours',
        key: 'planned_hours',
        align: 'right',
        render: (v: number) => num(v, 1),
      },
      {
        title: t('ZENCHEF.ANALYTICS.COL_CLOCKED_H'),
        dataIndex: 'clocked_hours',
        key: 'clocked_hours',
        align: 'right',
        render: (v: number | null) => num(v, 1),
      },
      {
        title: t('ZENCHEF.ANALYTICS.COL_COVERS_CLOCKED_H'),
        dataIndex: 'covers_per_clocked_hour',
        key: 'covers_per_clocked_hour',
        align: 'right',
        render: (v: number | null) => num(v, 2),
      },
    ];

    if (costsVisible) {
      columns.push(
        {
          title: t('ZENCHEF.ANALYTICS.COL_PLANNED_COST'),
          dataIndex: 'planned_cost',
          key: 'planned_cost',
          align: 'right',
          render: (v: number | null) => money(v),
        },
        {
          title: t('ZENCHEF.ANALYTICS.COL_CLOCKED_COST'),
          dataIndex: 'clocked_cost',
          key: 'clocked_cost',
          align: 'right',
          render: (v: number | null) => money(v),
        },
        {
          title: t('ZENCHEF.ANALYTICS.COL_COST_PER_COVER'),
          key: 'cost_per_cover',
          align: 'right',
          render: (_: unknown, row: CoversAnalyticsDay) =>
            money(row.clocked_cost_per_cover !== null ? row.clocked_cost_per_cover : row.planned_cost_per_cover),
        },
      );
    }

    return columns;
  }, [t, costsVisible, money]);

  const sectionColumns: ColumnsType<CoversAnalyticsSection> = useMemo(() => {
    const columns: ColumnsType<CoversAnalyticsSection> = [
      {
        title: t('ZENCHEF.ANALYTICS.COL_SECTION'),
        key: 'section',
        render: (_: unknown, row: CoversAnalyticsSection) =>
          row.section_id === null ? t('ZENCHEF.ANALYTICS.NO_SECTION') : row.name ?? `#${row.section_id}`,
      },
      { title: t('ZENCHEF.ANALYTICS.COL_COVERS'), dataIndex: 'covers', key: 'covers', align: 'right' },
      { title: t('ZENCHEF.ANALYTICS.COL_WALK_IN'), dataIndex: 'walk_in_covers', key: 'walk_in_covers', align: 'right' },
      {
        title: t('ZENCHEF.ANALYTICS.COL_PLANNED_H'),
        dataIndex: 'planned_hours',
        key: 'planned_hours',
        align: 'right',
        render: (v: number) => num(v, 1),
      },
      {
        title: t('ZENCHEF.ANALYTICS.COL_CLOCKED_H'),
        dataIndex: 'clocked_hours',
        key: 'clocked_hours',
        align: 'right',
        render: (v: number) => num(v, 1),
      },
    ];

    if (costsVisible) {
      columns.push(
        {
          title: t('ZENCHEF.ANALYTICS.COL_PLANNED_COST'),
          dataIndex: 'planned_cost',
          key: 'planned_cost',
          align: 'right',
          render: (v: number | null) => money(v),
        },
        {
          title: t('ZENCHEF.ANALYTICS.COL_CLOCKED_COST'),
          dataIndex: 'clocked_cost',
          key: 'clocked_cost',
          align: 'right',
          render: (v: number | null) => money(v),
        },
        {
          title: t('ZENCHEF.ANALYTICS.KPI_COST_PER_COVER_PLANNED'),
          dataIndex: 'planned_cost_per_cover',
          key: 'planned_cost_per_cover',
          align: 'right',
          render: (v: number | null) => money(v),
        },
        {
          title: t('ZENCHEF.ANALYTICS.KPI_COST_PER_COVER_CLOCKED'),
          dataIndex: 'clocked_cost_per_cover',
          key: 'clocked_cost_per_cover',
          align: 'right',
          render: (v: number | null) => money(v),
        },
      );
    }

    return columns;
  }, [t, costsVisible, money]);

  const sourceColumns: ColumnsType<CoversAnalyticsSource> = useMemo(
    () => [
      {
        title: t('ZENCHEF.ANALYTICS.COL_SOURCE'),
        dataIndex: 'source',
        key: 'source',
        render: (source: string) => t(`ZENCHEF.ANALYTICS.SOURCE.${source.toUpperCase()}`, { defaultValue: source }),
      },
      { title: t('ZENCHEF.ANALYTICS.COL_COVERS'), dataIndex: 'covers', key: 'covers', align: 'right' },
      { title: t('ZENCHEF.ANALYTICS.COL_BOOKINGS'), dataIndex: 'bookings', key: 'bookings', align: 'right' },
    ],
    [t],
  );

  const serviceColumns: ColumnsType<CoversAnalyticsService> = useMemo(
    () => [
      {
        title: t('ZENCHEF.ANALYTICS.COL_SERVICE'),
        dataIndex: 'name',
        key: 'name',
        render: (name: string | null) => name ?? t('ZENCHEF.ANALYTICS.SERVICE_UNKNOWN'),
      },
      { title: t('ZENCHEF.ANALYTICS.COL_COVERS'), dataIndex: 'covers', key: 'covers', align: 'right' },
      { title: t('ZENCHEF.ANALYTICS.COL_BOOKINGS'), dataIndex: 'bookings', key: 'bookings', align: 'right' },
      { title: t('ZENCHEF.ANALYTICS.COL_WALK_IN'), dataIndex: 'walk_in_covers', key: 'walk_in_covers', align: 'right' },
      { title: t('ZENCHEF.ANALYTICS.COL_NOSHOW'), dataIndex: 'no_show_covers', key: 'no_show_covers', align: 'right' },
    ],
    [t],
  );

  const hourlyChart = useMemo(() => {
    const hours = analytics?.hours ?? [];
    const busy = hours.filter((h) => h.covers > 0).map((h) => h.hour);
    const first = busy.length ? Math.min(...busy) : 0;
    const last = busy.length ? Math.max(...busy) : 23;
    const visible = hours.filter((h) => h.hour >= first && h.hour <= last);

    return {
      labels: visible.map((h) => `${h.hour}h`),
      datasets: [
        {
          label: t('ZENCHEF.ANALYTICS.BOOKED'),
          data: visible.map((h) => h.covers - h.walk_in_covers),
          backgroundColor: colors.green,
        },
        {
          label: t('ZENCHEF.ANALYTICS.WALK_IN'),
          data: visible.map((h) => h.walk_in_covers),
          backgroundColor: colors.orange,
        },
      ],
    };
  }, [analytics, t]);

  // Covers per day over the period, no-shows dashed. No-shows are only known
  // for past days (null afterwards), so that line stops at today.
  const dailyChart = useMemo(() => {
    const days = analytics?.days ?? [];

    return {
      labels: days.map((d) => moment(d.date).format('DD/MM')),
      datasets: [
        {
          label: t('ZENCHEF.ANALYTICS.COL_COVERS'),
          data: days.map((d) => d.covers),
          borderColor: colors.green,
          backgroundColor: colors.green,
          tension: 0.25,
          pointRadius: 2,
        },
        {
          label: t('ZENCHEF.ANALYTICS.COL_NOSHOW'),
          data: days.map((d) => d.no_show_covers),
          borderColor: colors.red,
          backgroundColor: colors.red,
          borderDash: [6, 4],
          tension: 0.25,
          pointRadius: 2,
        },
      ],
    };
  }, [analytics, t]);

  const updateBracket = (index: number, field: 'end' | 'staff', value: number | null) => {
    setEditableBrackets((prev) => prev.map((b, i) => (i === index ? { ...b, [field]: value ?? 0 } : b)));
  };

  const bracketsAreValid = (brackets: ApplyCalibrationBracket[]): boolean => {
    if (brackets.length === 0) {
      return false;
    }
    let previousEnd = 0;
    for (const b of brackets) {
      if (!(b.end > previousEnd) || !(b.staff > 0)) {
        return false;
      }
      previousEnd = b.end;
    }
    return true;
  };

  const onApply = () => {
    if (!bracketsAreValid(editableBrackets)) {
      message.error(t('ZENCHEF.ANALYTICS.CALIB_INVALID'));
      return;
    }
    applyCalibration(editableBrackets, {
      onSuccess: () => message.success(t('ZENCHEF.ANALYTICS.CALIB_APPLIED')),
      onError: () => message.error(t('ZENCHEF.ANALYTICS.CALIB_ERROR')),
    });
  };

  const onSaveRooms = () => {
    saveRooms(
      rooms.map((room: ZenchefRoom) => ({
        zenchef_room_id: room.zenchef_room_id,
        section_id: roomSections[room.zenchef_room_id] ?? null,
      })),
      {
        onSuccess: () => message.success(t('ZENCHEF.ANALYTICS.ROOMS_SAVED')),
        onError: () => message.error(t('ZENCHEF.ANALYTICS.ROOMS_ERROR')),
      },
    );
  };

  if (!statusLoading && !installed) {
    return (
      <Wrapper>
        <h2>{t('ZENCHEF.ANALYTICS.TITLE')}</h2>
        <Alert
          type="info"
          showIcon
          message={t('ZENCHEF.ANALYTICS.NOT_INSTALLED')}
          description={t('ZENCHEF.ANALYTICS.NOT_INSTALLED_DESC')}
        />
      </Wrapper>
    );
  }

  return (
    <Wrapper>
      <Row justify="space-between" align="middle" style={{ marginBottom: 16 }}>
        <Col>{!embedded && <h2>{t('ZENCHEF.ANALYTICS.TITLE')}</h2>}</Col>
        <Col>
          <RangePicker
            allowClear={false}
            value={range}
            onChange={(values) => {
              if (values && values[0] && values[1]) {
                setRange([values[0].startOf('day'), values[1].startOf('day')]);
              }
            }}
          />
        </Col>
      </Row>

      {historyImport && (
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
          message={t('ZENCHEF.ANALYTICS.HISTORY_IMPORT_IN_PROGRESS', {
            done: historyImport.done,
            total: historyImport.total,
          })}
          description={t('ZENCHEF.ANALYTICS.HISTORY_IMPORT_DESC')}
        />
      )}

      <ZenchefSetupChecklist className="zc-services zc-setup" hideWhenConfigured />

      <Spin spinning={loading || statusLoading}>
        {analytics?.labour_scope === 'sections' && (
          <Alert type="info" showIcon style={{ marginBottom: 16 }} message={t('ZENCHEF.ANALYTICS.SCOPE_SECTIONS')} />
        )}

        <Row gutter={16} className="zc-cards">
          <Col span={6}>
            <Card>
              <Statistic title={t('ZENCHEF.ANALYTICS.KPI_COVERS')} value={summary?.covers ?? 0} />
            </Card>
          </Col>
          <Col span={6}>
            <Card>
              <Statistic title={t('ZENCHEF.ANALYTICS.KPI_WALK_IN_SHARE')} value={pct(summary?.walk_in_share)} />
            </Card>
          </Col>
          <Col span={6}>
            <Card>
              <Statistic title={t('ZENCHEF.ANALYTICS.KPI_NOSHOW')} value={pct(summary?.no_show_rate)} />
            </Card>
          </Col>
          <Col span={6}>
            <Card>
              <Statistic
                title={t('ZENCHEF.ANALYTICS.KPI_COVERS_CLOCKED')}
                value={num(summary?.covers_per_clocked_hour, 2)}
              />
            </Card>
          </Col>
        </Row>

        <Row gutter={16} className="zc-cards">
          <Col span={6}>
            <Card>
              <Statistic
                title={t('ZENCHEF.ANALYTICS.KPI_LEAD_TIME')}
                value={`${num(summary?.avg_lead_time_days, 1)} ${t('ZENCHEF.ANALYTICS.DAYS_UNIT')}`}
              />
            </Card>
          </Col>
          <Col span={6}>
            <Card>
              <Statistic title={t('ZENCHEF.ANALYTICS.KPI_PARTY_SIZE')} value={num(summary?.avg_party_size, 1)} />
            </Card>
          </Col>
          {costsVisible && (
            <>
              <Col span={6}>
                <Card>
                  <Statistic
                    title={t('ZENCHEF.ANALYTICS.KPI_COST_PER_COVER_PLANNED')}
                    value={money(summary?.planned_cost_per_cover)}
                  />
                </Card>
              </Col>
              <Col span={6}>
                <Card>
                  <Statistic
                    title={t('ZENCHEF.ANALYTICS.KPI_COST_PER_COVER_CLOCKED')}
                    value={money(summary?.clocked_cost_per_cover)}
                  />
                </Card>
              </Col>
            </>
          )}
        </Row>

        <div className="zc-section-title">{t('ZENCHEF.ANALYTICS.DAILY_CHART_TITLE')}</div>
        <Card>
          <div className="zc-chart">
            <Line
              data={dailyChart}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                interaction: { mode: 'index', intersect: false },
                scales: { y: { beginAtZero: true } },
              }}
            />
          </div>
        </Card>

        <div className="zc-section-title">{t('ZENCHEF.ANALYTICS.HOURLY_TITLE')}</div>
        <Card>
          <div className="zc-chart">
            <Bar
              data={hourlyChart}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                scales: { x: { stacked: true }, y: { stacked: true, beginAtZero: true } },
              }}
            />
          </div>
        </Card>

        <div className="zc-section-title">{t('ZENCHEF.ANALYTICS.DAILY_TITLE')}</div>
        <Table<CoversAnalyticsDay>
          rowKey="date"
          size="small"
          columns={dayColumns}
          dataSource={analytics?.days ?? []}
          pagination={false}
          scroll={{ x: true }}
        />

        <Row gutter={16}>
          <Col span={16}>
            <div className="zc-section-title">{t('ZENCHEF.ANALYTICS.SECTIONS_TITLE')}</div>
            <Table<CoversAnalyticsSection>
              rowKey={(row) => String(row.section_id ?? 0)}
              size="small"
              columns={sectionColumns}
              dataSource={analytics?.sections ?? []}
              pagination={false}
              scroll={{ x: true }}
            />
          </Col>
          <Col span={8}>
            <div className="zc-section-title">{t('ZENCHEF.ANALYTICS.SOURCES_TITLE')}</div>
            <Table<CoversAnalyticsSource>
              rowKey="source"
              size="small"
              columns={sourceColumns}
              dataSource={analytics?.sources ?? []}
              pagination={false}
            />
          </Col>
        </Row>

        <div className="zc-section-title">{t('ZENCHEF.ANALYTICS.SERVICES_TITLE')}</div>
        <Table<CoversAnalyticsService>
          rowKey={(row) => row.name ?? '_unknown'}
          size="small"
          columns={serviceColumns}
          dataSource={analytics?.services ?? []}
          pagination={false}
        />
      </Spin>

      <ZenchefServicesProposal className="zc-services" />

      <div className="zc-section-title">{t('ZENCHEF.ANALYTICS.ROOMS_TITLE')}</div>
      <Card>
        <Spin spinning={roomsLoading}>
          {rooms.length === 0 ? (
            <Empty description={t('ZENCHEF.ANALYTICS.ROOMS_EMPTY')} />
          ) : (
            <>
              <p style={{ color: colors.grey }}>{t('ZENCHEF.ANALYTICS.ROOMS_HELP')}</p>
              {rooms.map((room: ZenchefRoom) => (
                <Row key={room.zenchef_room_id} gutter={8} align="middle" style={{ marginBottom: 8 }}>
                  <Col span={8}>{room.name ?? `#${room.zenchef_room_id}`}</Col>
                  <Col span={10}>
                    <Select<number>
                      allowClear
                      style={{ width: '100%' }}
                      placeholder={t('ZENCHEF.ANALYTICS.SELECT_SECTION')}
                      value={roomSections[room.zenchef_room_id] ?? undefined}
                      onChange={(value?: number) =>
                        setRoomSections((prev) => ({ ...prev, [room.zenchef_room_id]: value ?? null }))
                      }
                    >
                      {availableSections.map((section) => (
                        <Select.Option key={section.id} value={section.id}>
                          {section.name}
                        </Select.Option>
                      ))}
                    </Select>
                  </Col>
                </Row>
              ))}
              <Button type="primary" loading={isSavingRooms} onClick={onSaveRooms} style={{ marginTop: 8 }}>
                {t('ZENCHEF.ANALYTICS.ROOMS_SAVE')}
              </Button>
            </>
          )}
        </Spin>
      </Card>

      <div className="zc-section-title">{t('ZENCHEF.ANALYTICS.CALIB_TITLE')}</div>
      <Card>
        <Row gutter={16} align="middle" style={{ marginBottom: 16 }}>
          <Col>
            <span style={{ marginRight: 8 }}>{t('ZENCHEF.ANALYTICS.CALIB_WINDOW')}</span>
            <Select value={weeks} onChange={(v) => setWeeks(v)} style={{ width: 140 }}>
              <Select.Option value={4}>4 {t('ZENCHEF.ANALYTICS.WEEKS')}</Select.Option>
              <Select.Option value={8}>8 {t('ZENCHEF.ANALYTICS.WEEKS')}</Select.Option>
              <Select.Option value={12}>12 {t('ZENCHEF.ANALYTICS.WEEKS')}</Select.Option>
            </Select>
          </Col>
          <Col>
            {calibration?.observed_covers_per_staff != null && (
              <Tag color="blue">
                {t('ZENCHEF.ANALYTICS.CALIB_RATIO')}: {num(calibration.observed_covers_per_staff, 2)}{' '}
                {t('ZENCHEF.ANALYTICS.CALIB_RATIO_UNIT')}
              </Tag>
            )}
          </Col>
        </Row>

        <Spin spinning={calibLoading}>
          {calibration && !calibration.reliable ? (
            <Alert
              type="warning"
              showIcon
              message={t('ZENCHEF.ANALYTICS.CALIB_UNRELIABLE')}
              description={`${calibration.data_points} ${t('ZENCHEF.ANALYTICS.CALIB_POINTS')}`}
            />
          ) : (
            <>
              <p style={{ color: colors.grey }}>{t('ZENCHEF.ANALYTICS.CALIB_HELP')}</p>
              {editableBrackets.map((b, index) => (
                <Row key={index} gutter={8} align="middle" style={{ marginBottom: 8 }}>
                  <Col>
                    <span>{t('ZENCHEF.ANALYTICS.CALIB_UPTO')}</span>
                  </Col>
                  <Col>
                    <InputNumber
                      min={1}
                      value={b.end}
                      onChange={(v) => updateBracket(index, 'end', typeof v === 'number' ? v : null)}
                    />
                  </Col>
                  <Col>
                    <span>{t('ZENCHEF.ANALYTICS.CALIB_COVERS_ARROW')}</span>
                  </Col>
                  <Col>
                    <InputNumber
                      min={1}
                      value={b.staff}
                      onChange={(v) => updateBracket(index, 'staff', typeof v === 'number' ? v : null)}
                    />
                  </Col>
                  <Col>
                    <span>{t('ZENCHEF.ANALYTICS.CALIB_STAFF')}</span>
                  </Col>
                </Row>
              ))}
              <Popconfirm
                title={t('ZENCHEF.ANALYTICS.CALIB_CONFIRM')}
                onConfirm={onApply}
                okText={t('GLOBAL.YES')}
                cancelText={t('GLOBAL.NO')}
                disabled={editableBrackets.length === 0}
              >
                <Button
                  type="primary"
                  loading={isSaving}
                  disabled={editableBrackets.length === 0}
                  style={{ marginTop: 12 }}
                >
                  {t('ZENCHEF.ANALYTICS.CALIB_APPLY')}
                </Button>
              </Popconfirm>
            </>
          )}
        </Spin>
      </Card>
    </Wrapper>
  );
};

export default ZenchefAnalytics;
