import Icon from '@/components/icon/Icon';
import { useAppState } from '@/hooks/use-app-state';
import { useWindowSize } from '@/hooks/use-window-size';
import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { IShift } from '@/types/shift.model';
import { getContrast, handleError } from '@/utils';
import { isRandstadShift } from '@/utils/randstadShift';
import {
  faCalendar as fasCalendar,
  faCalendarWeek as fasCalendarWeek,
  faCircleInfo as fasCircleInfo,
  faClock as fasClock,
  faMoneyBill1 as fasMoneyBill1,
  faMoon as fasMoon,
  faSun as fasSun,
  faUsers as fasUsers,
} from '@fortawesome/free-solid-svg-icons';
import { Avatar, Badge, Button, Col, Divider, Drawer, Empty, Row, Spin, Tag, Tooltip, Typography, message } from 'antd';
import axios from 'axios';
import moment from 'moment';
import React, { Dispatch, useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { shallowEqual, useDispatch, useSelector } from 'react-redux';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';
import ShiftTasks from '../daily/components/ShiftTasks';
import { ActionType, updateShiftAndContext } from '../redux/actions';
import { InitialStateType } from '../redux/store';
import ShiftAttributes from './ShiftAttributes';
import ShiftDetailsIcons from './ShiftDetailsIcons';

const { Text, Title } = Typography;

interface ReplacementCandidate {
  ressource_record_id: number;
  ressource_main_id: number;
  first_name: string;
  last_name: string;
  hourly_cost: number;
  hr_max_hours_week: number;
  employee_type_name: string;
  skill_ids: string[];
  skill_names: string[];
  section_ids: number[];
  section_names: string[];
  total_hours_worked: number;
  total_shifts: number;
  current_week_hours: number;
  evening_shifts_count: number;
  morning_shifts_count: number;
  weekend_shifts_count: number;
  replacement_score: number;
  explanation?: string;
  score_breakdown: {
    base: number;
    historical: number;
    skills: number;
    contract_hours: number;
    performance: number;
    status: number;
  };
}

interface FindReplacementResponse {
  candidates: ReplacementCandidate[];
  ai: {
    used: boolean;
    tokens: {
      prompt_tokens: number;
      completion_tokens: number;
      total_tokens: number;
    };
    processing_time_ms: number;
  };
}

interface Props {
  className?: string;
  visible: boolean;
  onClose: () => void;
}

const DrawerFindReplacement: React.FC<Props> = ({ className, visible, onClose }) => {
  const { state: appContextState } = useContext(AppContext);
  const { activeSection, activeDepartmentId, activeDepartment, sections, skills, userCategories } = appContextState;
  const { users, inactiveUsers, features } = useAppState();
  const { t } = useTranslation(undefined, { useSuspense: false });
  const dispatch: Dispatch<ActionType> = useDispatch();
  const history = useHistory();
  const { drawerWidth } = useWindowSize();

  const [candidates, setCandidates] = useState<ReplacementCandidate[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [assigning, setAssigning] = useState<number | null>(null);
  const [showShiftDetails, setShowShiftDetails] = useState<boolean>(false);

  const { selectedShift, startDate, endDate, picker, shiftsMap, usersMap, tagsByShiftId } = useSelector(
    ({ selectedShift, startDate, endDate, picker, shiftsMap, usersMap, tagsByShiftId }: InitialStateType) => ({
      selectedShift,
      startDate,
      endDate,
      picker,
      shiftsMap,
      usersMap,
      tagsByShiftId,
    }),
    shallowEqual,
  );

  const currentShift = (selectedShift?.id && shiftsMap?.get(selectedShift.id)) || selectedShift;
  const currentUser = currentShift?.userRecordId ? usersMap?.get(currentShift.userRecordId) : currentShift?.user;
  const currentPersonName =
    currentUser?.displayName ||
    (currentUser ? [currentUser.firstname, currentUser.lastname].filter(Boolean).join(' ') : null) ||
    currentShift?.resource?.name ||
    '—';

  const shiftStart = currentShift?.start;
  const shiftEnd = currentShift?.end;
  const price = currentShift?.price ?? 0;
  const pause = currentShift?.pause ?? { paid: 0, unpaid: 0 };
  const duration =
    shiftStart != null && shiftEnd != null
      ? moment
          .duration(shiftEnd - shiftStart, 'seconds')
          .subtract(pause.unpaid ?? 0, 'seconds')
          .asMinutes()
      : 0;
  const pauseDurationInMinutes = moment.duration((pause.paid ?? 0) + (pause.unpaid ?? 0), 'seconds').asMinutes();
  const hrCodeId =
    activeDepartment?.hr_codes && currentShift?.hr_code
      ? activeDepartment.hr_codes.find((code) => code.id === currentShift.hr_code)?.code
      : undefined;
  const shiftTags =
    currentShift?.id &&
    tagsByShiftId &&
    activeDepartment?.scheduleParams?.shift_tags_enabled &&
    tagsByShiftId[currentShift.id]
      ? tagsByShiftId[currentShift.id]
      : [];

  useEffect(() => {
    if (!visible || !selectedShift?.id) {
      return;
    }
    setCandidates([]);
    setLoading(true);
    const cancelTokenSource = axios.CancelToken.source();

    axios
      .get<FindReplacementResponse>(`${process.env.REACT_APP_API_URL}/v3/shifts/${selectedShift.id}/find-replacement`, {
        params: {
          departmentId: activeDepartmentId,
        },
        cancelToken: cancelTokenSource.token,
      })
      .then(({ data }) => {
        const sortedCandidates = [...data.candidates].sort((a, b) => b.replacement_score - a.replacement_score);
        setCandidates(sortedCandidates);
        setLoading(false);
      })
      .catch((error) => {
        if (!axios.isCancel(error)) {
          handleError(error);
          setLoading(false);
        }
      });

    return () => {
      cancelTokenSource.cancel();
    };
  }, [visible, selectedShift?.id, activeDepartmentId]);

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  const getScoreBadge = (score: number) => {
    if (score >= 115) {
      return { label: t('SHIFTS.FIND_REPLACEMENT_MODAL.SCORE_IDEAL'), color: '#52c41a' };
    } else if (score >= 100) {
      return { label: t('SHIFTS.FIND_REPLACEMENT_MODAL.SCORE_EXCELLENT'), color: '#1890ff' };
    } else if (score >= 80) {
      return { label: t('SHIFTS.FIND_REPLACEMENT_MODAL.SCORE_GOOD'), color: '#faad14' };
    } else {
      return { label: t('SHIFTS.FIND_REPLACEMENT_MODAL.SCORE_ACCEPTABLE'), color: '#ff4d4f' };
    }
  };

  const renderScoreBreakdown = (breakdown: ReplacementCandidate['score_breakdown']) => {
    return (
      <div className="score-breakdown">
        <div className="score-breakdown-item">
          <Text type="secondary">{t('SHIFTS.FIND_REPLACEMENT_MODAL.BASE_SCORE')}:</Text>
          <Text strong>{breakdown.base}</Text>
        </div>
        <div className="score-breakdown-item">
          <Text type="secondary">{t('SHIFTS.FIND_REPLACEMENT_MODAL.HISTORICAL_SCORE')}:</Text>
          <Text strong>{breakdown.historical}</Text>
        </div>
        <div className="score-breakdown-item">
          <Text type="secondary">{t('SHIFTS.FIND_REPLACEMENT_MODAL.SKILLS_SCORE')}:</Text>
          <Text strong>{breakdown.skills}</Text>
        </div>
        <div className="score-breakdown-item">
          <Text type="secondary">{t('SHIFTS.FIND_REPLACEMENT_MODAL.CONTRACT_HOURS_SCORE')}:</Text>
          <Text strong>{breakdown.contract_hours}</Text>
        </div>
        <div className="score-breakdown-item">
          <Text type="secondary">{t('SHIFTS.FIND_REPLACEMENT_MODAL.PERFORMANCE_SCORE')}:</Text>
          <Text strong>{breakdown.performance}</Text>
        </div>
        <div className="score-breakdown-item">
          <Text type="secondary">{t('SHIFTS.FIND_REPLACEMENT_MODAL.STATUS_SCORE')}:</Text>
          <Text strong>{breakdown.status}</Text>
        </div>
      </div>
    );
  };

  const handleAssign = async (candidate: ReplacementCandidate) => {
    const values: IShift = {
      id: selectedShift?.id,
      start: selectedShift?.start,
      end: selectedShift?.end,
    };

    // The menu does not offer this on a Randstad shift; refuse rather than assign if one
    // reaches here anyway, because anyone but another linked talent releases the order.
    if (currentShift && isRandstadShift(currentShift, features, [...users, ...inactiveUsers])) {
      message.error(t('interim.replacement-not-available'));
      return;
    }

    setAssigning(candidate.ressource_record_id);
    updateShiftAndContext(
      dispatch,
      values,
      values,
      {
        picker,
        startDate,
        endDate: endDate.unix(),
        departmentId: activeDepartmentId,
        sectionId: activeSection,
        userRecordId: `${candidate.ressource_record_id}`,
        department: activeDepartment,
        activeSection,
        skills,
        userStatus: userCategories,
      },
      () => {
        message.success(
          t('SHIFTS.ASSIGN.SUCCESS', {
            displayName: `${candidate.first_name} ${candidate.last_name}`,
          }),
        );
        setAssigning(null);
        onClose();
      },
    );
  };

  return (
    <Drawer
      title={selectedShift?.userRecordId ? t('SHIFTS.FIND_REPLACEMENT') : t('SHIFTS.FIND_IDEAL_COLLABORATOR')}
      placement="right"
      onClose={onClose}
      visible={visible}
      width={drawerWidth}
      className={className}
    >
      {currentShift && (
        <div className="current-shift-wrapper">
          <div className="current-shift-card">
            <div className="current-shift-header">
              <div className="current-shift-user">
                <div
                  className="current-shift-avatar-wrap"
                  role={currentShift.userRecordId ? 'button' : undefined}
                  onClick={() => {
                    if (currentShift.userRecordId) {
                      history.push(`/app/team/collaborators/${currentShift.userRecordId}/dashboard`);
                    }
                  }}
                >
                  <Avatar src={currentUser?.picture} size={40} className="current-shift-avatar">
                    {currentUser
                      ? getInitials(currentUser.firstname ?? '', currentUser.lastname ?? '')
                      : currentPersonName !== '—'
                      ? currentPersonName
                          .split(' ')
                          .map((s) => s.charAt(0))
                          .join('')
                          .slice(0, 2)
                          .toUpperCase()
                      : '—'}
                  </Avatar>
                </div>
                <div className="current-shift-user-info">
                  <Text
                    strong
                    className={currentShift.userRecordId ? 'current-shift-name-link' : ''}
                    onClick={() => {
                      if (currentShift.userRecordId) {
                        history.push(`/app/team/collaborators/${currentShift.userRecordId}/dashboard`);
                      }
                    }}
                  >
                    {currentPersonName}
                  </Text>
                  {currentUser?.userType?.name && (
                    <Text type="secondary" className="current-shift-status">
                      {currentUser.userType.name}
                    </Text>
                  )}
                </div>
              </div>
              <div className="current-shift-right">
                <Tag className="current-shift-times-tag">
                  {shiftStart != null && shiftEnd != null
                    ? `${moment.unix(shiftStart).format('HH:mm')} – ${moment.unix(shiftEnd).format('HH:mm')}`
                    : '—'}
                </Tag>
                <div className="current-shift-actions">
                  <Button
                    type="link"
                    size="small"
                    onClick={() => setShowShiftDetails((v) => !v)}
                    className="current-shift-view-details-btn"
                    style={{ fontWeight: 'normal' }}
                  >
                    {showShiftDetails
                      ? t('SHIFTS.FIND_REPLACEMENT_MODAL.HIDE_DETAILS')
                      : t('SHIFTS.FIND_REPLACEMENT_MODAL.VIEW_DETAILS')}
                  </Button>
                </div>
              </div>
            </div>
            {showShiftDetails && (
              <div className="current-shift-details">
                {(currentShift.tasks?.length ?? 0) > 0 && (
                  <div className="current-shift-detail-block">
                    <ShiftTasks tasks={currentShift.tasks ?? []} shiftId={currentShift.id!} />
                  </div>
                )}
                <div className="current-shift-detail-block current-shift-detail-stats">
                  <ShiftDetailsIcons
                    hidePrice={!activeDepartment?.scheduleParams?.showShiftPrice}
                    currency={activeDepartment?.currency}
                    durationInMinutes={duration}
                    pauseDurationInMinutes={pauseDurationInMinutes}
                    price={price}
                    clockings={currentShift.clocking}
                  />
                </div>
                {(currentShift.section ||
                  (currentShift.skills?.length ?? 0) > 0 ||
                  shiftTags.length > 0 ||
                  hrCodeId ||
                  (currentShift.attributes?.length ?? 0) > 0) && (
                  <div className="current-shift-detail-tags">
                    {currentShift.section &&
                      (() => {
                        const bg = currentShift.section.background || currentShift.section.color || '#000';
                        return (
                          <span
                            className="current-shift-tag current-shift-tag-section"
                            style={{
                              backgroundColor: bg,
                              color: currentShift.section.color || getContrast(bg),
                            }}
                          >
                            {currentShift.section.name || currentShift.section.section_name}
                          </span>
                        );
                      })()}
                    {currentShift.skills?.map((skill) => {
                      const bg = skill.background || '#000';
                      return (
                        <span
                          key={`skill_${skill.id}`}
                          className="current-shift-tag current-shift-tag-skill"
                          style={{
                            backgroundColor: bg,
                            color: skill.color || getContrast(bg),
                          }}
                        >
                          {skill.name || skill.skill_name}
                        </span>
                      );
                    })}
                    {shiftTags.map((t) => (
                      <span
                        key={`tag_${t.id}`}
                        className="current-shift-tag current-shift-tag-custom"
                        style={{
                          border: `2px solid ${t.color}`,
                          color: t.color,
                          background: '#FFF',
                        }}
                      >
                        {t.label}
                      </span>
                    ))}
                    {hrCodeId && <span className="current-shift-tag current-shift-tag-hr">{hrCodeId}</span>}
                    {(currentShift.attributes?.length ?? 0) > 0 && (
                      <ShiftAttributes attributes={currentShift.attributes ?? []} />
                    )}
                  </div>
                )}
                {currentShift.comment?.trim() && (
                  <>
                    <Divider plain className="current-shift-comment-divider" />
                    <div className="current-shift-comment">{currentShift.comment}</div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {currentShift && <Divider style={{ margin: '16px 0' }} />}

      {loading ? (
        <div className="loading-container">
          <Spin size="large" />
          <Text type="secondary" style={{ marginTop: 16, display: 'block' }}>
            {t('SHIFTS.FIND_REPLACEMENT_MODAL.LOADING')}
          </Text>
        </div>
      ) : candidates.length === 0 ? (
        <Empty description={t('SHIFTS.FIND_REPLACEMENT_MODAL.NO_CANDIDATES')} />
      ) : (
        <div className="candidates-container">
          {candidates.map((candidate) => {
            const user = users.find((u) => u.recordId == String(candidate.ressource_record_id));
            const picture = user?.picture || null;
            const initials = getInitials(candidate.first_name, candidate.last_name);
            const scoreBadge = getScoreBadge(candidate.replacement_score);

            return (
              <div key={candidate.ressource_record_id} className="candidate-card">
                <div className="candidate-card-body">
                  <div className="candidate-header-row">
                    <Avatar src={picture} size={64} className="candidate-avatar">
                      {initials}
                    </Avatar>
                    <div className="candidate-name-block">
                      <Text
                        strong
                        className="candidate-name candidate-name-link"
                        onClick={() =>
                          history.push(`/app/team/collaborators/${candidate.ressource_record_id}/dashboard`)
                        }
                      >
                        {`${candidate.first_name} ${candidate.last_name}`}
                      </Text>
                      <Tooltip title={candidate.explanation?.trim() || undefined}>
                        <Tag
                          className="score-tag"
                          style={{
                            border: `1px solid ${scoreBadge.color}`,
                          }}
                        >
                          <Icon icon={fasCircleInfo} /> {scoreBadge.label}
                        </Tag>
                      </Tooltip>
                    </div>
                    <span className="candidate-type-badge">{candidate.employee_type_name}</span>
                  </div>

                  <Row gutter={[16, 16]} className="candidate-stats-row">
                    <Col span={12}>
                      <div className="stat-cell">
                        <Text className="stat-label">{t('SHIFTS.FIND_REPLACEMENT_MODAL.HOURLY_COST')}</Text>
                        <div className="stat-icon-value-row">
                          <Icon icon={fasMoneyBill1} className="stat-icon" />
                          <Text strong className="stat-value">
                            {candidate.hourly_cost.toFixed(2)}
                            {t('SHIFTS.FIND_REPLACEMENT_MODAL.CURRENCY_SYMBOL')}
                          </Text>
                        </div>
                      </div>
                    </Col>
                    <Col span={12}>
                      <div className="stat-cell">
                        <Text className="stat-label">{t('SHIFTS.FIND_REPLACEMENT_MODAL.CURRENT_WEEK_HOURS')}</Text>
                        <div className="stat-icon-value-row">
                          <Icon icon={fasClock} className="stat-icon" />
                          <Text strong className="stat-value">
                            {candidate.current_week_hours}
                            {t('SHIFTS.FIND_REPLACEMENT_MODAL.HOURS_SEPARATOR')}
                            {candidate.hr_max_hours_week}
                            {t('SHIFTS.FIND_REPLACEMENT_MODAL.HOURS_SUFFIX')}
                          </Text>
                        </div>
                      </div>
                    </Col>
                    <Col span={12}>
                      <div className="stat-cell">
                        <Text className="stat-label">{t('SHIFTS.FIND_REPLACEMENT_MODAL.TOTAL_HOURS_WORKED')}</Text>
                        <div className="stat-icon-value-row">
                          <Icon icon={fasCalendar} className="stat-icon" />
                          <Text strong className="stat-value">
                            {candidate.total_hours_worked}
                            {t('SHIFTS.FIND_REPLACEMENT_MODAL.HOURS_SUFFIX')}
                          </Text>
                        </div>
                      </div>
                    </Col>
                    <Col span={12}>
                      <div className="stat-cell">
                        <Text className="stat-label">{t('SHIFTS.FIND_REPLACEMENT_MODAL.TOTAL_SHIFTS')}</Text>
                        <div className="stat-icon-value-row">
                          <Icon icon={fasUsers} className="stat-icon" />
                          <Text strong className="stat-value">
                            {candidate.total_shifts}
                          </Text>
                        </div>
                      </div>
                    </Col>
                  </Row>

                  <div className="shift-tags-row">
                    <Badge showZero className="shift-badge">
                      <Tag className="shift-tag">
                        <Icon icon={fasSun} /> {t('SHIFTS.FIND_REPLACEMENT_MODAL.MORNING_SHIFTS')} :{' '}
                        {candidate.morning_shifts_count}
                      </Tag>
                    </Badge>
                    <Badge showZero className="shift-badge">
                      <Tag className="shift-tag">
                        <Icon icon={fasMoon} /> {t('SHIFTS.FIND_REPLACEMENT_MODAL.EVENING_SHIFTS')} :{' '}
                        {candidate.evening_shifts_count}
                      </Tag>
                    </Badge>
                    <Badge showZero className="shift-badge">
                      <Tag className="shift-tag">
                        <Icon icon={fasCalendarWeek} /> {t('SHIFTS.FIND_REPLACEMENT_MODAL.WEEKEND_SHIFTS')} :{' '}
                        {candidate.weekend_shifts_count}
                      </Tag>
                    </Badge>
                  </div>

                  <div className="candidate-assign-row">
                    <Button
                      type="primary"
                      size="large"
                      loading={assigning === candidate.ressource_record_id}
                      onClick={() => handleAssign(candidate)}
                      className="candidate-assign-btn"
                    >
                      {t('SHIFTS.FIND_REPLACEMENT_MODAL.ASSIGN')}
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Drawer>
  );
};

export default styled(DrawerFindReplacement)`
  .ant-drawer-body {
    padding: 16px;
    margin-bottom: 0;
    background: #f5f5f5;
  }

  .ant-drawer-header {
    background: #f5f5f5;
    border-bottom: 1px solid ${colors.greyLight};
    padding: 16px 24px;
  }

  .drawer-header {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
  }

  .loading-container {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 60px 20px;
  }

  .ant-empty-description {
    color: ${colors.grey};
  }

  .current-shift-wrapper {
    margin-bottom: 20px;
  }

  .current-shift-card {
    border-radius: 12px;
    padding: 16px;
    background: #d5f1e3;
    border: 1px solid #96d8b6;
    font-size: 16px;
  }

  .current-shift-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .current-shift-right {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 4px;
    flex-shrink: 0;
  }

  .current-shift-user {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
  }

  .current-shift-avatar-wrap {
    flex-shrink: 0;
    cursor: pointer;
    display: inline-block;
  }

  .current-shift-avatar {
    flex-shrink: 0;
  }

  .current-shift-user-info {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .current-shift-name-link {
    cursor: pointer;
    &:hover {
      color: ${colors.green};
      text-decoration: underline;
    }
  }

  .current-shift-status {
    font-size: 12px;
    color: ${colors.grey} !important;
  }

  .current-shift-times-tag {
    margin: 0;
    background: #000 !important;
    color: #fff !important;
    border: none;
    font-weight: 600;
    font-size: 11px;
  }

  .current-shift-actions {
    margin: 0;
  }

  .current-shift-view-details-btn {
    padding: 0;
    font-size: 13px;
    align-self: flex-end;
  }

  .current-shift-details {
    margin-top: 12px;
    padding-top: 12px;
    border-top: 1px solid ${colors.greyLight};
  }

  .current-shift-detail-block {
    margin-bottom: 10px;
    &:last-of-type {
      margin-bottom: 0;
    }
  }

  .current-shift-detail-stats {
    font-size: 12px;
    color: ${colors.grey};
  }

  .current-shift-detail-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 10px;
  }

  .current-shift-tag {
    display: inline-block;
    font-size: 11px;
    padding: 2px 8px;
    border-radius: 4px;
    font-weight: 500;
  }

  .current-shift-tag-hr {
    background: #000 !important;
    color: #fff !important;
  }

  .current-shift-comment-divider {
    margin: 12px 0 8px;
  }

  .current-shift-comment {
    font-size: 13px;
    color: ${colors.grey};
    white-space: pre-wrap;
    word-break: break-word;
  }

  .candidates-container {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .candidate-card {
    background: #fff;
    border-radius: 12px;
    border: 1px solid ${colors.greyLight};
    overflow: hidden;
  }

  .candidate-card-body {
    padding: 20px;
  }

  .candidate-header-row {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    margin-bottom: 16px;
  }

  .candidate-avatar {
    flex-shrink: 0;
    border: 2px solid ${colors.greyLight};
  }

  .candidate-name-block {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .candidate-name {
    font-size: 16px;
    color: ${colors.lightBlack};
    display: block;
  }

  .candidate-name-link {
    cursor: pointer;

    &:hover {
      color: ${colors.green};
      text-decoration: underline;
    }
  }

  .candidate-assign-row {
    display: flex;
    justify-content: flex-end;
    margin-top: 8px;
  }

  .score-tag {
    align-self: flex-start;
    font-weight: 600;
    font-size: 12px;
    padding: 4px 10px;
    border-radius: 6px;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    margin: 0;
  }

  .candidate-type-badge {
    flex-shrink: 0;
    border: 1px solid ${colors.lightBlack};
    font-weight: 600;
    font-size: 13px;
    padding: 6px 14px;
    border-radius: 6px;
  }

  .candidate-stats-row {
    margin-bottom: 16px;
  }

  .stat-cell {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
  }

  .stat-icon-value-row {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .stat-icon {
    color: #333;
    font-size: 16px;
    flex-shrink: 0;
  }

  .stat-label {
    font-size: 13px;
    color: #666;
    line-height: 1.3;
  }

  .stat-value {
    font-size: 16px;
    font-weight: 600;
    color: #333;
  }

  .shift-tags-row {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    margin-bottom: 16px;
  }

  .shift-badge {
    .ant-badge-count {
      min-width: 20px;
      height: 20px;
      line-height: 20px;
      font-size: 11px;
      font-weight: 600;
      border-radius: 10px;
    }
  }

  .shift-tag {
    margin: 0;
    padding: 8px 12px;
    font-size: 12px;
    font-weight: 500;
    border: none;
    border-radius: 8px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }

  .shift-tag.morning {
    background: #fff3e0;
    color: #e65100;
  }

  .shift-tag.evening {
    background: #e8eaf6;
    color: #3949ab;
  }

  .shift-tag.weekend {
    background: #fce4ec;
    color: #ad1457;
  }

  .candidate-tags-collapse {
    margin-bottom: 12px;
    background: transparent;

    .ant-collapse-item {
      border-bottom: 1px solid ${colors.greyLight};

      &:last-child {
        border-bottom: none;
      }
    }

    .ant-collapse-header {
      padding: 6px 0 !important;
      min-height: auto !important;
      align-items: center;
    }

    .ant-collapse-content-box {
      padding: 6px 0 !important;
    }

    .ant-collapse-content {
      border-top: none;
    }
  }

  .tags-wrap {
    display: flex;
    flex-wrap: wrap;
  }

  .section-tag {
    font-size: 12px;
    font-weight: 600;
    padding: 6px 12px;
    border-radius: 8px;
    margin: 0;
  }

  .skill-tag {
    font-size: 12px;
    font-weight: 600;
    padding: 6px 12px;
    border-radius: 8px;
    margin: 0;
  }

  .candidate-assign-btn {
    height: 44px;
    font-weight: 600;
    font-size: 15px;
    border-radius: 8px;
    background: ${colors.green};
    border: none;

    &:hover {
      background: #009544;
      border: none;
      color: #fff;
    }
  }

  .score-breakdown {
    display: flex;
    flex-direction: column;
    gap: 10px;
    min-width: 220px;
    padding: 4px 0;
  }

  .score-breakdown-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 4px 0;
    border-bottom: 1px solid rgba(0, 0, 0, 0.06);

    &:last-child {
      border-bottom: none;
    }

    .ant-typography {
      margin: 0;
    }

    span[role='text'] {
      font-weight: 600;
      color: ${colors.lightBlack};
    }
  }
`;
