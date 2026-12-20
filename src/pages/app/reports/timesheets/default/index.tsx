import Icon from '@/components/icon/Icon';
import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { IAttribut } from '@/types/attribut.model';
import { IDepartment } from '@/types/department.model';
import { FeatureGroup, FeatureSlug } from '@/types/feature-slugs.generated';
import { ISkill } from '@/types/skill.model';
import { IExtraColum } from '@/types/timesheet.model';
import { getContrast, hasFeature, hasGroup, minutesToHoursAndOrMinutes } from '@/utils';
import { clockingDistancesInKm } from '@/utils/clockingRange';
import { PlusCircleOutlined } from '@ant-design/icons';
import { Button, Spin, Table, Tooltip } from 'antd';
import { FormInstance } from 'antd/lib/form';
import moment from 'moment';
import 'moment-timezone';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import Tag from '../../../components/Tag';
import DrawerClocking from './DrawerClocking';
import VirtualTable from './VirtualTable';
moment.tz.setDefault('Atlantic/Reykjavik');

export type ExportMode = 'XLS' | 'PDF' | null;
interface Props {
  className?: string;
  headerForm: FormInstance<any>;
  activeDepartment?: IDepartment;
  dataSource: any[];
  extraColumns: IExtraColum[];
  hiddenColumns: string[];
  loadingDataSource: boolean;
  loadingMore: boolean;
  columns: any[];
  hideColumns: { [key: string]: boolean };
  headerHeight: number;
  setCounter: React.Dispatch<React.SetStateAction<number>>;
  setColumns: React.Dispatch<React.SetStateAction<any[]>>;
  setClockingModalParams: React.Dispatch<React.SetStateAction<any>>;
}

const FREE_CLOCKING_COLOR = colors.red;
const CLOCKIN_ACCOUNT_COLOR = '#000';

const AppReportTimesheetsDefaultView: React.FC<Props> = ({
  className,
  activeDepartment,
  headerForm,
  dataSource,
  extraColumns,
  loadingDataSource,
  loadingMore,
  columns,
  hideColumns,
  hiddenColumns,
  headerHeight,
  setColumns,
  setClockingModalParams,
  setCounter,
}) => {
  const { t, i18n } = useTranslation(undefined, { useSuspense: false });
  const {
    state: { customHrCodes, features, featuresContext, tags },
  } = useContext(AppContext);
  const [activeClockingId, setActiveClockingId] = useState<string | null>(null);
  const [windowHeight, setWindowHeight] = useState(0);
  const [dataSourceExplode, setDataSourceExplode] = useState<any[]>([]);
  const [defaultColumns, setDefaultColumns] = useState<any[]>([]);
  const [previousOffset, setPreviousOffset] = useState<number>(0);
  const staticGrid = React.useRef<any | undefined>();

  const ROW_COLOR = hasGroup(features, FeatureGroup.PLANNING) ? FREE_CLOCKING_COLOR : CLOCKIN_ACCOUNT_COLOR;

  useEffect(() => {
    moment.tz.setDefault('Atlantic/Reykjavik');
    moment.updateLocale(i18n.language, {
      week: {
        dow: 1,
      },
    });
    setDefaultColumns([
      {
        title: t('GLOBAL.NAME'),
        key: 'name',
        fixed: 'left',
        width: 180,
        textWrap: 'word-break',
        ellipsis: true,
        // eslint-disable-next-line react/display-name
        render: (text: any, record: any, index: number) => {
          const { type, name, bigTotal = false } = record;
          if (['shift', 'dayoff', 'free-clocking'].includes(type)) {
            return <div style={styles[type as string]}>{name}</div>;
          } else if (['summary-planned', 'summary-clocking', 'summary-dayoff'].includes(record.type)) {
            switch (record.type) {
              case 'summary-planned': {
                return (
                  <span style={styles[record.type as string]}>
                    {t(`REPORTS.CONTROL_OF_SERVICES.${bigTotal ? 'BIG_' : ''}TOTAL_PERIOD`).toLocaleUpperCase()}
                  </span>
                );
              }
              case 'summary-clocking': {
                return (
                  <span style={styles[record.type as string]}>
                    {t(`REPORTS.CONTROL_OF_SERVICES.${bigTotal ? 'BIG_' : ''}TOTAL_CLOCKING`).toLocaleUpperCase()}
                  </span>
                );
              }
              case 'summary-dayoff': {
                return (
                  <span style={styles[record.type as string]}>
                    {t(`REPORTS.CONTROL_OF_SERVICES.${bigTotal ? 'BIG_' : ''}TOTAL_DAYOFF`).toLocaleUpperCase()}
                  </span>
                );
              }
            }
          }
        },
      },
      {
        title: t('GLOBAL.USER_CATEGORY_SHORT'),
        key: 'status',
        width: 180,
        // eslint-disable-next-line react/display-name
        render: (text: any, record: any) => {
          const { type, userType } = record;
          if (['shift', 'dayoff', 'free-clocking'].includes(type)) {
            return <span style={styles[type as string]}>{userType?.name}</span>;
          }
        },
      },
      ...(hasFeature(features, FeatureSlug.SECTIONS)
        ? [
            {
              title: t('GLOBAL.SECTION'),
              key: 'section',
              width: 180,
              // eslint-disable-next-line react/display-name
              render: (text: any, record: any) => {
                if (['shift', 'free-clocking', 'clocking'].includes(record.type)) {
                  const { section } = record;
                  if (section) {
                    const { color, background, name } = section;
                    return (
                      <Tag
                        size="large"
                        color={color}
                        background={background}
                        name={name}
                        style={{
                          maxWidth: '100%',
                          textOverflow: 'ellipsis',
                          overflow: 'hidden',
                        }}
                      />
                    );
                  } else {
                    return (
                      <Tag size="large" background={'#F9F9F9'} color={'#F9F9F9'} name={'-'} style={{ width: '100%' }} />
                    );
                  }
                }
              },
            },
          ]
        : []),
      ...(hasFeature(features, FeatureSlug.SKILLS)
        ? [
            {
              title: t('GLOBAL.SKILLS'),
              key: 'skills',
              width: 180,
              // eslint-disable-next-line react/display-name
              render: (text: any, record: any) => {
                if (['shift', 'clocking', 'free-clocking'].includes(record.type)) {
                  const skills = record.skills;
                  const skillsLength = skills.length;
                  if (skillsLength) {
                    const { color, background, name } = skills[0];
                    if (skillsLength > 1) {
                      const otherSkills = skills
                        .slice(1)
                        .map((skill: ISkill) => skill.name)
                        .join(', ');
                      return (
                        <React.Fragment>
                          <Tag
                            size="large"
                            color={color}
                            background={background}
                            name={name}
                            style={{
                              maxWidth: '100%',
                              textOverflow: 'ellipsis',
                              overflow: 'hidden',
                            }}
                          />
                          <Tooltip title={otherSkills}>
                            <span>
                              <Tag size="large" background={colors.blueExtraLight} name={`+ ${skillsLength - 1} ...`} />
                            </span>
                          </Tooltip>
                        </React.Fragment>
                      );
                    } else {
                      return (
                        <Tag
                          size="large"
                          color={color}
                          background={background}
                          name={name}
                          style={{
                            maxWidth: '100%',
                            textOverflow: 'ellipsis',
                            overflow: 'hidden',
                          }}
                        />
                      );
                    }
                  } else {
                    return (
                      <Tag size="large" background={'#F9F9F9'} color={'#F9F9F9'} name={'-'} style={{ width: '100%' }} />
                    );
                  }
                }
              },
            },
          ]
        : []),
      {
        title: t('GLOBAL.ATTRIBUTES'),
        key: 'attributes',
        width: 180,
        // eslint-disable-next-line react/display-name
        render: (text: any, record: any) => {
          const { type } = record;
          if (['shift', 'free-clocking', 'clocking'].includes(type)) {
            const { attributes } = record;
            const attributesLength = attributes.length;
            if (attributesLength) {
              const { color, background, name } = attributes[0];
              if (attributesLength > 1) {
                const otherAttributes = attributes
                  .slice(1)
                  .map((attribute: IAttribut) => attribute.name)
                  .join(', ');
                return (
                  <React.Fragment>
                    <Tag
                      size="large"
                      color={color}
                      background={background}
                      name={name}
                      style={{
                        maxWidth: '100%',
                        textOverflow: 'ellipsis',
                        overflow: 'hidden',
                      }}
                    />
                    <Tooltip title={otherAttributes}>
                      <span>
                        <Tag size="large" background={colors.blueExtraLight} name={`+ ${attributesLength - 1} ...`} />
                      </span>
                    </Tooltip>
                  </React.Fragment>
                );
              } else {
                return (
                  <Tag
                    size="large"
                    color={color}
                    background={background}
                    name={name}
                    style={{
                      maxWidth: '100%',
                      textOverflow: 'ellipsis',
                      overflow: 'hidden',
                    }}
                  />
                );
              }
            } else {
              return <Tag size="large" background={'#F9F9F9'} color={'#F9F9F9'} name={'-'} style={{ width: '100%' }} />;
            }
          } else if (type === 'dayoff') {
            return (
              <Tag
                size="large"
                background={'#7F8894'}
                color={'white'}
                name={record.dayoff?.name?.toUpperCase()}
                style={{
                  width: '100%',
                  maxWidth: '100%',
                  textOverflow: 'ellipsis',
                  overflow: 'hidden',
                }}
              />
            );
          }
        },
      },
      {
        title: t('general.tags'),
        key: 'tags',
        width: 180,
        render: (text: any, record: any) => {
          const tagValues = record?.tags?.map((id: string) => tags.find((tag) => tag.id == id))?.filter((t) => t);

          if (!tagValues || !tagValues?.length) {
            return <Tag size="large" background={'#F9F9F9'} color={'#F9F9F9'} name={'-'} style={{ width: '100%' }} />;
          }

          if (tagValues.length > 1) {
            const otherTags = tagValues
              .slice(1)
              .map((t) => t.label)
              .join(', ');
            return (
              <React.Fragment>
                <Tag
                  size="large"
                  color={getContrast(tagValues[0].color)}
                  background={tagValues[0].color}
                  name={tagValues[0].label}
                  style={{
                    maxWidth: '100%',
                    textOverflow: 'ellipsis',
                    overflow: 'hidden',
                  }}
                />
                <Tooltip title={otherTags}>
                  <span>
                    <Tag size="large" background={colors.blueExtraLight} name={`+ ${tagValues.length - 1} ...`} />
                  </span>
                </Tooltip>
              </React.Fragment>
            );
          } else {
            return (
              <Tag
                size="large"
                color={getContrast(tagValues[0].color)}
                background={tagValues[0].color}
                name={tagValues[0].label}
                style={{
                  maxWidth: '100%',
                  textOverflow: 'ellipsis',
                  overflow: 'hidden',
                }}
              />
            );
          }
        },
      },
      {
        title: '',
        key: 'icon',
        width: 120,
        align: 'right',
        // eslint-disable-next-line react/display-name
        render: (text: any, record: any) => {
          const flagOutsideClockings = activeDepartment?.clockinParams?.clocking_range_flagging_enabled;
          const { clockIn: clockingDistance, clockOut: clockOutDistance } = clockingDistancesInKm(
            record,
            activeDepartment,
          );

          switch (record.type) {
            case 'clocking': {
              const logsWithoutRobot = record.logs && record.logs.filter((log: any) => log.recordId !== 0);
              return (
                <div className="column-icon">
                  {logsWithoutRobot.length > 0 && (
                    <Tooltip title={t('REPORTS.HR_TIMESHEETS.HAS_LOGS')}>
                      <i className="icon-edit" style={{ color: 'cornflowerblue' }}></i>
                    </Tooltip>
                  )}
                  {record.homeworking && <i className="icon-home" style={{ color: 'cornflowerblue' }}></i>}
                  <i className="icon-clock" style={{ color: 'cornflowerblue' }}></i>
                  {record.hasComment && <i className="icon-doc-text-inv" style={{ color: 'cornflowerblue' }}></i>}
                  {record.hasPicture && <i className="icon-camera" style={{ color: 'cornflowerblue' }}></i>}
                  {flagOutsideClockings &&
                    activeDepartment?.clockinParams?.clocking_range_flagging_limit! <= clockingDistance && (
                      <Tooltip title={t('REPORTS.HR_TIMESHEETS.CLOCKING_OUTSIDE_RANGE')}>
                        <Icon
                          icon={['fas', 'arrow-right-to-bracket']}
                          color="cornflowerblue"
                          style={{ margin: '0 1px' }}
                        />
                      </Tooltip>
                    )}
                  {flagOutsideClockings &&
                    activeDepartment?.clockinParams?.clocking_range_flagging_limit! <= clockOutDistance && (
                      <Tooltip title={t('REPORTS.HR_TIMESHEETS.CLOCKOUT_OUTSIDE_RANGE')}>
                        <Icon
                          icon={['fas', 'arrow-right-from-bracket']}
                          color={colors.red}
                          style={{ margin: '0 1px' }}
                        />
                      </Tooltip>
                    )}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    {record?.origin && record?.origin && record.origin !== 'manual' && (
                      <Tooltip overlay={t(`CLOCKINGS.ORIGINS.CHECK_IN.${record.origin}`)}>
                        <i
                          className={`icon-${
                            record.origin == 'pos' || record.origin == 'pos-v3' || record.origin == 'pos-v4'
                              ? 'tablet'
                              : record.origin == 'mobile-v3' || record.origin == 'mobile-v4'
                              ? 'mobile'
                              : ''
                          }`}
                          style={{
                            color: colors.blueLightPastel,
                            rotate:
                              record.origin == 'pos' || record.origin == 'pos-v3' || record.origin == 'pos-v4'
                                ? '90deg'
                                : '',
                          }}
                        />
                      </Tooltip>
                    )}
                    {record?.origin_clock_out && record?.origin_clock_out && record.origin_clock_out !== 'manual' && (
                      <Tooltip overlay={t(`CLOCKINGS.ORIGINS.CHECK_OUT.${record.origin_clock_out}`)}>
                        <i
                          className={`icon-${
                            record.origin_clock_out == 'pos' ||
                            record.origin_clock_out == 'pos-v3' ||
                            record.origin_clock_out == 'pos-v4'
                              ? 'tablet'
                              : record.origin_clock_out == 'mobile-v3' || record.origin_clock_out == 'mobile-v4'
                              ? 'mobile'
                              : ''
                          }`}
                          style={{
                            color: colors.red,
                            rotate:
                              record.origin == 'pos' || record.origin == 'pos-v3' || record.origin == 'pos-v4'
                                ? '90deg'
                                : '',
                          }}
                        />
                      </Tooltip>
                    )}
                  </div>
                </div>
              );
            }
            case 'free-clocking': {
              const logsWithoutRobot = record.logs && record.logs.filter((log: any) => log.recordId !== 0);
              return (
                <div className="column-icon">
                  {flagOutsideClockings &&
                    activeDepartment?.clockinParams?.clocking_range_flagging_limit! <= clockingDistance && (
                      <Tooltip title={t('REPORTS.HR_TIMESHEETS.CLOCKING_OUTSIDE_RANGE')}>
                        <Icon
                          icon={['fas', 'arrow-right-to-bracket']}
                          color="cornflowerblue"
                          style={{ margin: '0 1px' }}
                        />
                      </Tooltip>
                    )}
                  {flagOutsideClockings &&
                    activeDepartment?.clockinParams?.clocking_range_flagging_limit! <= clockOutDistance && (
                      <Tooltip title={t('REPORTS.HR_TIMESHEETS.CLOCKOUT_OUTSIDE_RANGE')}>
                        <Icon
                          icon={['fas', 'arrow-right-from-bracket']}
                          color={colors.red}
                          style={{ margin: '0 1px' }}
                        />
                      </Tooltip>
                    )}
                  {['manual'].includes(record.origin) && (
                    <Tooltip title={t('CLOCKINGS.ORIGINS.CHECK_IN.manual')}>
                      <Icon icon={['fas', 'user-plus']} color={colors.blueLightPastel} />
                    </Tooltip>
                  )}
                  {['manual'].includes(record.origin_clock_out) && !!record.end && (
                    <Tooltip title={t('CLOCKINGS.ORIGINS.CHECK_OUT.manual')}>
                      <Icon icon={['fas', 'user-plus']} color={colors.red} />
                    </Tooltip>
                  )}
                  {logsWithoutRobot.length > 0 && (
                    <Tooltip title={t('REPORTS.HR_TIMESHEETS.HAS_LOGS')}>
                      <i className="icon-edit" style={{ color: ROW_COLOR }}></i>
                    </Tooltip>
                  )}
                  {record.homeworking && <i className="icon-home" style={{ color: ROW_COLOR }}></i>}
                  {!record?.approved && (
                    <i
                      className="icon-attention"
                      style={{
                        color: ROW_COLOR,
                      }}
                    />
                  )}
                  {record.hasComment && <i className="icon-doc-text-inv" style={{ color: ROW_COLOR }}></i>}
                  {record.hasPicture && <i className="icon-camera" style={{ color: ROW_COLOR }}></i>}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    {record?.origin && record?.origin && record.origin !== 'manual' && (
                      <Tooltip overlay={t(`CLOCKINGS.ORIGINS.CHECK_IN.${record.origin}`)}>
                        <i
                          className={`icon-${
                            record.origin == 'pos' || record.origin == 'pos-v3' || record.origin == 'pos-v4'
                              ? 'tablet'
                              : record.origin == 'mobile-v3' || record.origin == 'mobile-v4'
                              ? 'mobile'
                              : ''
                          }`}
                          style={{
                            color: colors.blueLightPastel,
                            rotate:
                              record.origin == 'pos' || record.origin == 'pos-v3' || record.origin == 'pos-v4'
                                ? '90deg'
                                : '',
                          }}
                        />
                      </Tooltip>
                    )}
                    {record?.origin_clock_out && record?.origin_clock_out && record.origin_clock_out !== 'manual' && (
                      <Tooltip overlay={t(`CLOCKINGS.ORIGINS.CHECK_OUT.${record.origin_clock_out}`)}>
                        <i
                          className={`icon-${
                            record.origin_clock_out == 'pos' ||
                            record.origin_clock_out == 'pos-v3' ||
                            record.origin_clock_out == 'pos-v4'
                              ? 'tablet'
                              : record.origin_clock_out == 'mobile-v3' || record.origin_clock_out == 'mobile-v4'
                              ? 'mobile'
                              : ''
                          }`}
                          style={{
                            color: colors.red,
                            rotate:
                              record.origin == 'pos' || record.origin == 'pos-v3' || record.origin == 'pos-v4'
                                ? '90deg'
                                : '',
                          }}
                        />
                      </Tooltip>
                    )}
                  </div>
                </div>
              );
            }
            case 'shift': {
              if (!hasFeature(features, FeatureSlug.CLOCKING)) {
                return null;
              }
              return (
                <div className="column-icon">
                  {record.homeworking && <i className="icon-home"></i>}
                  <Button
                    style={{
                      padding: 0,
                      width: 18.2,
                      height: 20.4,
                    }}
                    type="text"
                    onClick={() => {
                      const { id, userRecordId, start, end, skills = [], attributes } = record;
                      setClockingModalParams({
                        shiftId: id,
                        userRecordId,
                        start,
                        end,
                        skillIds: skills?.map((skill: ISkill) => skill.id),
                        attributeIds: attributes?.map((attribut: IAttribut) => attribut.id),
                        sectionId: record?.section?.id,
                      });
                    }}
                  >
                    <PlusCircleOutlined style={{ color: colors.green }} />
                  </Button>
                </div>
              );
            }
            default:
              return null;
          }
        },
      },
      {
        title: t('GLOBAL.DATE'),
        key: 'date',
        width: 130,
        // eslint-disable-next-line react/display-name
        render: (text: any, record: any) => {
          if (['shift', 'dayoff', 'clocking', 'free-clocking'].includes(record.type)) {
            return (
              <span style={styles[record.type as string]}>
                {moment
                  .unix(record.start)
                  .format(`ddd ${moment.localeData().longDateFormat('L').replace('YYYY', 'YY')}`)}
              </span>
            );
          }
        },
      },
      {
        title: t('GLOBAL.SHIFT'),
        key: 'shift',
        width: 120,
        // eslint-disable-next-line react/display-name
        render: (text: any, record: any) => {
          if (['shift', 'dayoff', 'clocking', 'free-clocking'].includes(record.type)) {
            return (
              <span style={styles[record.type as string]}>{`${moment.unix(record.start).format('HH:mm')} - ${
                record.end ? moment.unix(record.end).format('HH:mm') : '__:__'
              }`}</span>
            );
          } else if (['summary-planned', 'summary-clocking', 'summary-dayoff']) {
            return <span style={styles[record.type as string]}>{record.totalItems}</span>;
          }
        },
      },
      {
        title: (
          <Tooltip overlay={<span>{t('TIMESHEETS.COLUMNS.TS')}</span>}>
            {t('REPORTS.CONTROL_OF_SERVICES.TOTAL_TIME_CODE')}
          </Tooltip>
        ),
        key: 'totalTime',
        width: 120,
        // eslint-disable-next-line react/display-name
        render: (text: any, record: any) => {
          if (
            [
              'shift',
              'dayoff',
              'clocking',
              'free-clocking',
              'summary-planned',
              'summary-clocking',
              'summary-dayoff',
            ].includes(record.type)
          ) {
            return <span style={styles[record.type as string]}>{minutesToHoursAndOrMinutes(record.totalTime)}</span>;
          }
        },
      },
      {
        title: (
          <Tooltip overlay={<span>{t('TIMESHEETS.COLUMNS.TP')}</span>}>
            {t('REPORTS.CONTROL_OF_SERVICES.TOTAL_BREAK_CODE')}
          </Tooltip>
        ),
        key: 'totalPauses',
        width: 120,
        // eslint-disable-next-line react/display-name
        render: (text: any, record: any) => {
          const { type, totalPauses, dayoff } = record;
          if (['shift', 'clocking', 'free-clocking'].includes(type)) {
            const { paid, unpaid } = totalPauses;
            if (!!paid && !!unpaid) {
              return (
                <div className="column-pause">
                  <Tooltip
                    overlay={
                      <>
                        <div>{`${t('GLOBAL.PAID_BREAK')}: ${minutesToHoursAndOrMinutes(paid)}`}</div>
                        <div>{`${t('GLOBAL.UNPAID_BREAK')}: ${minutesToHoursAndOrMinutes(unpaid)}`}</div>
                      </>
                    }
                  >
                    <span style={styles[type as string]}>{minutesToHoursAndOrMinutes(paid + unpaid)}</span>
                  </Tooltip>
                </div>
              );
            }
            return (
              <div className="column-pause">
                {!!paid && (
                  <span style={styles[type as string]}>
                    <i className="paid-pause-icon">P</i>
                    {minutesToHoursAndOrMinutes(paid)}
                  </span>
                )}
                {!!unpaid && <span style={styles[type as string]}>{minutesToHoursAndOrMinutes(unpaid)}</span>}
                {!paid && !unpaid && <span style={styles[type as string]}>0m</span>}
              </div>
            );
          } else if (type === 'dayoff') {
            if (dayoff?.paid) {
              return (
                <div className="column-pause">
                  <span style={styles[type as string]}>
                    <i className="paid-pause-icon">P</i>
                  </span>
                </div>
              );
            }
          } else if (['summary-planned', 'summary-clocking', 'summary-dayoff'].includes(type)) {
            return (
              <div className="column-pause">
                <span style={styles[type as string]}>{minutesToHoursAndOrMinutes(totalPauses)}</span>
              </div>
            );
          }
        },
      },
      {
        title: (
          <Tooltip overlay={<span>{t('TIMESHEETS.COLUMNS.TR')}</span>}>
            {t('REPORTS.CONTROL_OF_SERVICES.TOTAL_WORK_CODE')}
          </Tooltip>
        ),
        key: 'totalWork',
        width: 120,
        // eslint-disable-next-line react/display-name
        render: (text: any, record: any) => {
          const { type } = record;
          if (type == 'summary-dayoff') {
            return <span style={styles[type as string]}>{minutesToHoursAndOrMinutes(record.totalTime)}</span>;
          }
          return <span style={styles[type as string]}>{minutesToHoursAndOrMinutes(record.totalWork)}</span>;
        },
      },
      {
        title: t('GLOBAL.COST'),
        key: 'price',
        width: 150,
        // eslint-disable-next-line react/display-name
        render: (text: any, record: any) => {
          if (
            [
              'shift',
              'dayoff',
              'clocking',
              'free-clocking',
              'summary-planned',
              'summary-clocking',
              'summary-dayoff',
            ].includes(record.type)
          ) {
            return (
              <span style={styles[record.type as string]}>
                {new Intl.NumberFormat(i18n.language, {
                  style: 'currency',
                  currency: activeDepartment?.currency || 'EUR',
                }).format(record.price)}
              </span>
            );
          }
        },
      },
      {
        title: t('GLOBAL.HR_CODE_SHORT'),
        key: 'hr_code',
        width: 150,
        // eslint-disable-next-line react/display-name
        render: (text: any, record: any) => {
          return <span>{record.hr_code}</span>;
        },
      },
    ]);
  }, [i18n.language, activeDepartment]);

  useEffect(() => {
    function handleResize() {
      setWindowHeight(window.innerHeight);
    }

    window.addEventListener('resize', handleResize);
    handleResize();
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const dataSourceExplode = [];
    for (let i = 0; i < dataSource.length; i++) {
      const element = dataSource[i];
      const children = element?.children;
      if (children?.length) {
        // Strip children for the flat row so Ant Table doesn't render them as
        // expandable rows on top of the flattened entries. Don't mutate the
        // original — dataSource is rebuilt on each paginated update.
        const { children: _omit, ...rest } = element;
        dataSourceExplode.push(rest);
        for (let j = 0; j < children.length; j++) {
          dataSourceExplode.push(children[j]);
        }
      } else {
        dataSourceExplode.push(element);
      }
    }
    setDataSourceExplode(dataSourceExplode);
  }, [dataSource]);

  const onRow = (row: any) => {
    if (['clocking', 'free-clocking'].includes(row.type)) {
      return {
        onClick: () => {
          setPreviousOffset((staticGrid?.current as any).state.scrollTop);
          setActiveClockingId(row.id);
        },
      };
    } else {
      return {};
    }
  };

  useEffect(() => {
    setColumns([
      ...defaultColumns.filter((column) => {
        if (column.key == 'status') {
          return false;
        }
        return !hiddenColumns?.includes(column.key);
      }),
      ...extraColumns
        .filter((x) => x.dataIndex !== 'hr_code')
        ?.map((extraColumn) => {
          const { name, dataIndex, type } = extraColumn;
          return {
            title: name,
            key: dataIndex,
            width: 100,
            // eslint-disable-next-line react/display-name
            render: (text: any, record: any) => {
              if (record?.extraColumns) {
                switch (type) {
                  case 'minutes': {
                    return (
                      <span style={styles[record.type as string]}>
                        {minutesToHoursAndOrMinutes(record?.extraColumns[dataIndex] || 0)}
                      </span>
                    );
                  }
                  case 'currency': {
                    return (
                      <span style={styles[record.type as string]}>
                        {new Intl.NumberFormat(i18n.language, {
                          style: 'currency',
                          currency: activeDepartment?.currency || 'EUR',
                        }).format(record?.extraColumns[dataIndex] || 0)}
                      </span>
                    );
                  }
                  default: {
                    return <span style={styles[record.type as string]}>{record?.extraColumns[dataIndex]}</span>;
                  }
                }
              }
            },
          };
        }),
    ]);
  }, [defaultColumns, extraColumns, hiddenColumns]);

  const onClockingSave = () => {
    headerForm.submit();
    setActiveClockingId(null);
  };

  useEffect(() => {
    (staticGrid?.current as any)?.scrollTo({ scrollLeft: 0, scrollTop: previousOffset });
  }, [dataSourceExplode]);

  const styles: { [key: string]: any } = {
    shift: {
      wordWrap: 'break-word',
      wordBreak: 'break-word',
      textOverflow: 'ellipsis',
      overflow: 'hidden',
    },
    dayoff: {
      wordWrap: 'break-word',
      wordBreak: 'break-word',
      textOverflow: 'ellipsis',
      overflow: 'hidden',
    },
    clocking: {
      color: 'cornflowerblue',
      wordWrap: 'break-word',
      wordBreak: 'break-word',
      textOverflow: 'ellipsis',
      overflow: 'hidden',
    },
    ['free-clocking']: {
      color: !hasGroup(features, FeatureGroup.PLANNING) ? 'black' : colors.red,
      wordWrap: 'break-word',
      wordBreak: 'break-word',
      textOverflow: 'ellipsis',
      overflow: 'hidden',
    },
    ['summary-planned']: {
      fontWeight: 'bold',
      color: '#000000',
      wordWrap: 'break-word',
      wordBreak: 'break-word',
      textOverflow: 'ellipsis',
      overflow: 'hidden',
    },
    ['summary-dayoff']: {
      fontWeight: 'bold',
      color: '#000000',
      wordWrap: 'break-word',
      wordBreak: 'break-word',
      textOverflow: 'ellipsis',
      overflow: 'hidden',
    },
    ['summary-clocking']: {
      fontWeight: 'bold',
      color: !hasGroup(features, FeatureGroup.PLANNING) ? 'black' : colors.red,
      wordWrap: 'break-word',
      wordBreak: 'break-word',
      textOverflow: 'ellipsis',
      overflow: 'hidden',
    },
  };

  return (
    <div className={className}>
      {(dataSource?.length === 0 || loadingDataSource) && <Table loading={loadingDataSource} columns={[]}></Table>}
      {!loadingDataSource && dataSource?.length > 0 && (
        <VirtualTable
          dataSource={dataSourceExplode}
          columns={columns?.filter((column) => !hideColumns[column.key])}
          rowKey="id"
          pagination={false}
          defaultExpandAllRows={true}
          rowClassName={(record: any) =>
            `${record.type} ${
              hasGroup(features, FeatureGroup.PLANNING) &&
              hasFeature(features, FeatureSlug.CLOCKING) &&
              record.type == 'shift' &&
              moment.unix(record.end).isBefore(moment()) &&
              record.children &&
              record.children.length == 0
                ? 'shift-without-clocking'
                : ''
            }`
          }
          scroll={{
            x: columns.reduce((a, b) => a + b, 0),
            y: windowHeight - 50 - headerHeight - 100 - (loadingMore ? 40 : 0),
          }}
          expandIconColumnIndex={-1}
          indentSize={0}
          onRow={onRow}
          staticGridRef={staticGrid}
          setPreviousOffset={setPreviousOffset}
          previousOffset={previousOffset}
        />
      )}
      {!loadingDataSource && loadingMore && (
        <div className="loading-more-indicator">
          <Spin size="small" />
          <span>{t('GLOBAL.LOADING')}</span>
        </div>
      )}

      <DrawerClocking
        clockingId={activeClockingId}
        visible={!!activeClockingId}
        onClose={() => {
          setActiveClockingId(null);
        }}
        setActiveClockingId={setActiveClockingId}
        dataSourceExplode={dataSourceExplode}
        setDataSourceExplode={setDataSourceExplode}
        updateDataSource={() => {
          setCounter(moment().unix());
        }}
        onSave={onClockingSave}
        staticGridRef={staticGrid}
      />
    </div>
  );
};

export default styled(React.memo(AppReportTimesheetsDefaultView))`
  .ant-table-fixed {
    table-layout: fixed;
  }

  .ant-table-tbody > tr > td {
    word-wrap: break-word;
    word-break: break-all;
  }

  .virtual-grid {
    .virtual-table-cell {
      display: flex;
      padding: 5px 16px;
      align-items: center;
      &.summary-planned,
      &.summary-clocking,
      &.summary-dayoff {
        background: ${colors.blueLight};
        td {
          background: ${colors.blueLight};
        }
      }
      &.clocking,
      &.free-clocking {
        cursor: pointer;
      }
      &.dayoff {
        background-color: ${colors.greenExtraLight};
      }
    }
  }

  .column-icon  {
    display: flex;
    width: 100%;
    justify-content: flex-end;
    align-items: center;
  }

  .column-pause {
    display: flex;
    span {
      display: flex;
      align-items: center;
      justify-content: center;
      .paid-pause-icon {
        width: 14px;
        height: 14px;
        display: flex;
        border-radius: 7px;
        background: #c4c4c4;
        color: white;
        font-size: 10px;
        margin-right: 3px;
        align-items: center;
        justify-content: center;
        font-weight: bold;
        font-style: normal;
      }
    }
  }

  .shift-without-clocking {
    background-color: ${colors.redExtraLight};
  }

  .loading-more-indicator {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 10px 0;
    background: ${colors.blueLight};
    color: ${colors.grey};
    font-size: 12px;
  }
`;
