import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { FeatureSlug } from '@/types/feature-slugs.generated';
import { IScheduleClocking } from '@/types/schedule-clocking.model';
import { getContrast, hasFeature, minutesToHoursAndOrMinutes } from '@/utils';
import { Divider, Tooltip } from 'antd';
import moment from 'moment';
import React, { useContext } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import {
  getClockingBreakMinutes,
  getClockingDurationMinutes,
  getClockingUnpaidBreakMinutes,
  getClockingWorkedMinutes,
} from '../utils';

interface Props {
  className?: string;
  clocking: IScheduleClocking;
  /** Journee figee par le verrou de paie : cadenas, curseur interdit, pas de drawer. */
  locked?: boolean;
  setActiveClocking: React.Dispatch<React.SetStateAction<IScheduleClocking | null>>;
}

const Clocking: React.FC<Props> = ({ className, clocking, locked, setActiveClocking }) => {
  const { t } = useTranslation();
  const {
    state: {
      activeDepartmentId,
      sections,
      features,
      featuresContext,
      skills,
      resources,
      tasks,
      activeDepartment,
      activeSection,
    },
    dispatch,
  } = useContext(AppContext);

  const attributes = resources.flatMap((resource) => resource.attributes || []);
  const section = sections.find((section) => section.id == clocking.section);
  const clockingSkills = (clocking.skill || '')
    .split(',')
    .map((skill) => {
      const found = skills.find((s) => s.id == skill);
      return found;
    })
    .filter((skill) => skill !== null && skill !== undefined);
  const clockingAttributes = (clocking.attribute || '')
    .split(',')
    .map((attribute) => {
      const found = attributes.find((a) => a.id == attribute);
      return found;
    })
    .filter((attribute) => attribute !== null && attribute !== undefined);

  const timezone = activeDepartment?.timezone;
  const paidClockinBreak = !!activeDepartment?.clockinParams?.paidClockinBreak;
  const durationMinutes = getClockingDurationMinutes(clocking, timezone);
  const breakMinutes = getClockingBreakMinutes(clocking, timezone);
  const unpaidBreakMinutes = getClockingUnpaidBreakMinutes(clocking, paidClockinBreak, timezone);
  const paidBreakMinutes = breakMinutes - unpaidBreakMinutes;
  const workedMinutes = getClockingWorkedMinutes(clocking, paidClockinBreak, timezone);

  const onClick = () => {
    if (locked) return;

    setActiveClocking(clocking);
  };

  return (
    <div className={`${className} ${locked ? 'locked' : ''}`} onClick={onClick}>
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div className={`times ${!clocking.enddate ? 'ongoing' : ''}`}>
            {moment(clocking.startdate).format('HH:mm')}
            {clocking.enddate ? ` - ${moment(clocking.enddate).format('HH:mm')}` : ' - ...'}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            {locked && (
              <Tooltip overlay="Période verrouillée pour la paie : aucune modification possible">
                <i className="icon-lock" style={{ color: colors.grey, marginRight: 3 }} />
              </Tooltip>
            )}
            {clocking?.origin && clocking?.origin && clocking.origin !== 'manual' && (
              <Tooltip overlay={t(`CLOCKINGS.ORIGINS.CHECK_IN.${clocking.origin}`)}>
                <i
                  className={`icon-${
                    clocking.origin == 'pos' || clocking.origin == 'pos-v3' || clocking.origin == 'pos-v4'
                      ? 'tablet'
                      : clocking.origin == 'mobile-v3' || clocking.origin == 'mobile-v4'
                      ? 'mobile'
                      : ''
                  }`}
                  style={{
                    color: colors.blueLightPastel,
                    rotate:
                      clocking.origin == 'pos' || clocking.origin == 'pos-v3' || clocking.origin == 'pos-v4'
                        ? '90deg'
                        : '',
                  }}
                />
              </Tooltip>
            )}
            {clocking?.origin_clock_out && clocking?.origin_clock_out && clocking.origin_clock_out !== 'manual' && (
              <Tooltip overlay={t(`CLOCKINGS.ORIGINS.CHECK_OUT.${clocking.origin_clock_out}`)}>
                <i
                  className={`icon-${
                    clocking.origin_clock_out == 'pos' ||
                    clocking.origin_clock_out == 'pos-v3' ||
                    clocking.origin_clock_out == 'pos-v4'
                      ? 'tablet'
                      : clocking.origin_clock_out == 'mobile-v3' || clocking.origin_clock_out == 'mobile-v4'
                      ? 'mobile'
                      : ''
                  }`}
                  style={{
                    color: colors.red,
                    rotate:
                      clocking.origin_clock_out == 'pos' ||
                      clocking.origin_clock_out == 'pos-v3' ||
                      clocking.origin_clock_out == 'pos-v4'
                        ? '90deg'
                        : '',
                  }}
                />
              </Tooltip>
            )}
          </div>
        </div>
        <div className="icons">
          <div className="icon">
            <i className="icon-clock" />
            <span>{minutesToHoursAndOrMinutes(durationMinutes) || `0${t('GLOBAL.MINUTE_UNIT')}`}</span>
          </div>
          {breakMinutes > 0 && (
            <Tooltip
              overlay={
                paidBreakMinutes > 0 && unpaidBreakMinutes > 0 ? (
                  <>
                    <div>{`${t('GLOBAL.PAID_BREAK')}: ${minutesToHoursAndOrMinutes(paidBreakMinutes)}`}</div>
                    <div>{`${t('GLOBAL.UNPAID_BREAK')}: ${minutesToHoursAndOrMinutes(unpaidBreakMinutes)}`}</div>
                  </>
                ) : unpaidBreakMinutes > 0 ? (
                  t('GLOBAL.UNPAID_BREAK')
                ) : (
                  t('GLOBAL.PAID_BREAK')
                )
              }
            >
              <div className="icon">
                <i className="icon-pause" />
                <span>{minutesToHoursAndOrMinutes(breakMinutes)}</span>
              </div>
            </Tooltip>
          )}
          {workedMinutes !== durationMinutes && (
            <Tooltip overlay={t('SCHEDULE.WORKTIME_SHORT')}>
              <div className="icon worktime">
                <i className="icon-stopwatch" />
                <span>{minutesToHoursAndOrMinutes(workedMinutes) || `0${t('GLOBAL.MINUTE_UNIT')}`}</span>
              </div>
            </Tooltip>
          )}
        </div>
        {hasFeature(features, FeatureSlug.TASKS) && (
          <div className="tasks">
            {clocking.tasks.map((task) => {
              const start = moment(task.startdate);
              const end = moment(task.enddate);
              const found = tasks.find((t) => t.id == String(task.task_id));
              if (!found) return;
              return (
                <div key={task.id} className="task">
                  <span>{found.name}</span>
                  <span>
                    {start.format('HH:mm')} {end ? ` - ${end.format('HH:mm')}` : ' - ...'}
                  </span>
                </div>
              );
            })}
          </div>
        )}
        {!activeSection && hasFeature(features, FeatureSlug.SECTIONS) && section && (
          <div
            className="section"
            style={{ backgroundColor: section.background, color: getContrast(section.background!) }}
          >
            {section.name}
          </div>
        )}
        {hasFeature(features, FeatureSlug.SKILLS) && clockingSkills.length > 0 && (
          <div className="skills">
            {clockingSkills.map((skill) => {
              if (!skill) return;
              return (
                <div
                  key={skill.id}
                  className="skill"
                  style={{ backgroundColor: skill.background, color: getContrast(skill.background!) }}
                >
                  {skill.name}
                </div>
              );
            })}
          </div>
        )}
        {hasFeature(features, FeatureSlug.ATTRIBUTES) && clockingAttributes.length > 0 && (
          <div className="attributes">
            {clockingAttributes.map((attribute) => {
              if (!attribute) return;
              return (
                <div
                  key={attribute.id}
                  className="attribute"
                  style={{ backgroundColor: attribute.background, color: getContrast(attribute.background!) }}
                >
                  {attribute.name}
                </div>
              );
            })}
          </div>
        )}
        {clocking.hr_code_id && <div className="hr-code">{clocking.hr_code_id}</div>}
        {clocking.comment && (
          <div className="comment-container">
            <Divider className="divider" />
            <span className="comment">{clocking.comment}</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default styled(Clocking)`
  background-color: ${colors.blueExtraLight};
  border-radius: 10px;
  padding: 7px;
  cursor: pointer;

  .times {
    &.ongoing {
      color: ${colors.green};
    }
  }

  .icons {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    column-gap: 6px;
    font-size: 10px;
    color: ${colors.grey};

    .icon {
      display: flex;
      align-items: center;
    }

    .worktime {
      color: ${colors.grey};
    }
  }

  .tasks {
    display: flex;
    flex-direction: column;
    color: ${colors.grey};

    .task {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 11px;
    }
  }

  .section {
    margin-top: 5px;
    padding: 0 5px;
    border-radius: 5px;
    font-size: 11px;
  }

  .skills {
    display: flex;
    align-items: center;
    column-gap: 5px;
    row-gap: 2px;
    flex-wrap: wrap;
    margin-top: 5px;

    .skill {
      padding: 0 5px;
      border-radius: 5px;
      font-size: 11px;
      margin-top: 2px;
    }
  }

  .attributes {
    display: flex;
    align-items: center;
    column-gap: 5px;
    row-gap: 2px;
    flex-wrap: wrap;
    margin-top: 5px;

    .attribute {
      padding: 0 5px;
      border-radius: 5px;
      font-size: 11px;
    }
  }

  .hr-code {
    background-color: #000;
    display: inline-block;
    color: #fff;
    padding: 0 5px;
    border-radius: 5px;
    margin-top: 5px;
    font-size: 11px;
  }

  .comment-container {
    .divider {
      margin: 0;
      margin-top: 10px;
    }

    .comment {
      font-size: 11px;
      color: ${colors.grey};
    }
  }

  /*
   * Meme gris que les shifts verrouilles du planning : le cadenas reste sur le
   * pointage, et le survol dit que c'est interdit.
   */
  &.locked {
    background-color: #bdbcc657;
    cursor: not-allowed;
  }
`;
