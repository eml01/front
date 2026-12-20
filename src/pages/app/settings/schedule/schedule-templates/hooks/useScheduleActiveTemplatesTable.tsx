import React, { useEffect, useState } from 'react';
import moment from 'moment/moment';
import colors from '@/styles/colors';
import { Button } from 'antd';
import { useTranslation } from 'react-i18next';
import { getContrast, WEEKDAYS } from '@/utils';
import { AlignType } from '@/types/alignType.model';
import { useAppState } from '@/hooks/use-app-state';
import { V4ShiftTemplateDetailResponse } from '../types';

export const useScheduleActiveTemplatesTable = (
  onEdit: (detail: V4ShiftTemplateDetailResponse) => void,
  onWantToDelete: (detailId: string) => void,
) => {
  const [columns, setColumns] = useState<any[]>([]);
  const { t } = useTranslation();
  const { users, skills, resources, tasks, dayoffs, activeDepartment, tags, customHrCodes } = useAppState();
  const hrCodes =
    activeDepartment?.hr_codes?.length
      ? activeDepartment.hr_codes
      : (customHrCodes?.map((c) => ({ id: c.id, code: c.hr_code || c.code, description: c.name || c.code })) ?? []);

  useEffect(() => {
    setColumns([
      {
        title: t('GLOBAL.USER'),
        dataIndex: 'ressourceRecordId',
        width: 140,
        render: (text: string, record: V4ShiftTemplateDetailResponse) => {
          if (String(record.ressourceRecordId) == '0') {
            return <span style={{ color: colors.green }}>{t('GLOBAL.FREE_SHIFT')}</span>;
          }

          const user = users.find((user) => user.recordId == String(record.ressourceRecordId));
          return user ? <span>{user.displayName}</span> : null;
        },
      },
      {
        title: t('GLOBAL.DAY'),
        dataIndex: 'day',
        width: 100,
        sorter: (a: V4ShiftTemplateDetailResponse, b: V4ShiftTemplateDetailResponse) => (a.dayNumber || 0) - (b.dayNumber || 0),
        render: (text: string, record: V4ShiftTemplateDetailResponse) => {
          if (record.dayNumber == null) {
            return null
          };
          
          const idx = record.dayNumber >= 0 && record.dayNumber <= 6 ? record.dayNumber : record.dayNumber - 1;
          return <span>{t(`GLOBAL.${WEEKDAYS[idx].toUpperCase()}`)}</span>;
        },
      },
      {
        title: t('GLOBAL.HOURS'),
        dataIndex: 'start',
        width: 120,
        render: (text: string, record: V4ShiftTemplateDetailResponse) => {
          return (
            <span>
              {record.startHour}:{(record.startMinute || 0) < 10 ? `0${record.startMinute || 0}` : record.startMinute} -{' '}
              {record.endHour}:{(record.endMinute || 0) < 10 ? `0${record.endMinute || 0}` : record.endMinute}
            </span>
          );
        },
      },
      {
        title: t('GLOBAL.TYPE'),
        dataIndex: 'shiftType',
        width: 120,
        render: (text: string, record: V4ShiftTemplateDetailResponse) => {
          if (!record.shiftType) {
            return null;
          };

          let dayoff = null;
          if (record.dayoffType && record.dayoffType !== '') {
            dayoff = dayoffs.find((dayoff) => dayoff.id == String(record.dayoffType));
          }
          
          return (
            <span>
              {record.shiftType == 2 ? t('GLOBAL.ABSENCE') : t('GLOBAL.SHIFT')}
              {dayoff && ` - ${dayoff.name}`}{' '}
              <span style={{ fontSize: 10, color: colors.grey }}>
                {record.dayoffPaid ? `(${t('GLOBAL.PAID')})` : ''}
              </span>
            </span>
          );
        },
      },
      {
        title: t('GLOBAL.BREAKS'),
        dataIndex: 'breaks',
        width: 100,
        render: (text: string, record: V4ShiftTemplateDetailResponse) => {
          if (!record.breaks || record.breaks.length == 0) return;
          return (
            <div>
              {record.breaks.map((breakItem) => (
                <span>
                  {breakItem.duration}min.{' '}
                  <span
                    style={{
                      fontSize: 10,
                      color: colors.grey,
                    }}
                  >
                    {breakItem.paid ? `(${t('GLOBAL.PAID')})` : ''}
                  </span>
                </span>
              ))}
            </div>
          );
        },
      },
      {
        title: t('GLOBAL.SKILLS'),
        dataIndex: 'skills',
        width: 140,
        render: (text: string, record: V4ShiftTemplateDetailResponse) => {
          if (!record?.skills?.length) {
            return null;
          };

          return (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 3 }}>
              {record.skills?.map((skillId) => {
                const skill = skills.find((skill) => skill.id == skillId);
                return skill ? (
                  <div
                    style={{
                      backgroundColor: skill.background,
                      color: getContrast(skill.background || '#FFF'),
                      padding: '2px 10px',
                      borderRadius: 8,
                      fontSize: 10,
                    }}
                  >
                    {skill.name}
                  </div>
                ) : null;
              })}
            </div>
          );
        },
      },
      {
        title: t('GLOBAL.ATTRIBUTES'),
        dataIndex: 'attributes',
        width: 140,
        render: (text: string, record: V4ShiftTemplateDetailResponse) => {
          if (!record?.attributes?.length) {
            return null;
          };

          return (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 3 }}>
              {record.attributes?.map((attributeId) => {
                const resource = resources.find((resource) =>
                  resource.attributes?.find((attribute) => attribute.id == attributeId),
                );
                if (!resource || !resource.attributes) return;
                const attribute = resource.attributes.find((attribute) => attribute.id == attributeId);
                if (!attribute) return;
                return (
                  <div
                    style={{
                      backgroundColor: attribute.background,
                      color: getContrast(attribute.background || '#FFF'),
                      padding: '2px 10px',
                      borderRadius: 8,
                      fontSize: 10,
                    }}
                  >
                    {attribute.name}
                  </div>
                );
              })}
            </div>
          );
        },
      },
      {
        title: t('GLOBAL.HR_CODE'),
        dataIndex: 'hrCode',
        width: 140,
        render: (text: string, record: V4ShiftTemplateDetailResponse) => {
          if (!record.hrCode) {
            return null
          };
          
          const hrCode = hrCodes.find((hr) => hr.id === record.hrCode || hr.code === record.hrCode);
          const displayName = hrCode?.description ?? hrCode?.code ?? record.hrCode;
          return (
            <span
              style={{
                backgroundColor: '#000',
                color: '#FFF',
                padding: '2px 5px',
                borderRadius: 8,
                fontSize: 10,
              }}
            >
              {displayName}
            </span>
          );
        },
      },
      {
        title: t('GLOBAL.TASKS'),
        dataIndex: 'tasks',
        width: 200,
        render: (text: string, record: V4ShiftTemplateDetailResponse) => {
          if (!record.tasks || record.tasks.length == 0) return;
          return (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 3 }}>
              {record.tasks.map((shiftTask) => {
                const task = tasks.find((task) => task.id == shiftTask.taskId);
                return task ? (
                  <div>
                    {task.name}: ({moment(shiftTask.startDate).format('HH:mm')} -{' '}
                    {moment(shiftTask.endDate).format('HH:mm')})
                  </div>
                ) : null;
              })}
            </div>
          );
        },
      },
      ...(activeDepartment?.scheduleParams?.shift_tags_enabled && tags.length > 0
        ? [
            {
              title: t('general.tags'),
              dataIndex: 'tagIds',
              width: 140,
              render: (text: string, record: V4ShiftTemplateDetailResponse) => {
                if (!record?.tagIds?.length) {
                  return null;
                }

                return (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 3 }}>
                    {record.tagIds?.map((tagId) => {
                      const tag = tags.find((tag) => tag.id == tagId);
                      return tag ? (
                        <div
                          key={tagId}
                          style={{
                            backgroundColor: tag.color,
                            color: getContrast(tag.color ?? '#FFF'),
                            padding: '2px 10px',
                            borderRadius: 8,
                            fontSize: 10,
                          }}
                        >
                          {tag.label}
                        </div>
                      ) : null;
                    })}
                  </div>
                );
              },
            },
          ]
        : []),
      {
        title: t('GLOBAL.ACTIONS'),
        dataIndex: 'action',
        width: 160,
        align: 'right' as AlignType,
        render: (text: string, record: V4ShiftTemplateDetailResponse) => {
          if (!record.id) return null;
          return (
            <>
              <Button
                type="text"
                onClick={(e) => {
                  onEdit(record);
                  e.stopPropagation();
                }}
              >
                <span style={{ color: colors.green, fontWeight: 'normal' }}>{t('GLOBAL.EDIT')}</span>
              </Button>
              <Button
                type="text"
                onClick={(e) => {
                  onWantToDelete(record.id)
                  e.stopPropagation();
                }}
              >
                <span style={{ color: colors.red, fontWeight: 'normal' }}>{t('GLOBAL.REMOVE')}</span>
              </Button>
            </>
          );
        },
      },
    ]);
  }, [users, skills, resources, tasks, dayoffs, activeDepartment, tags, customHrCodes, onWantToDelete]);

  return { columns };
};
