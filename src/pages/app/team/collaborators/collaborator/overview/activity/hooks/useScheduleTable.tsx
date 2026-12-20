import { useAppState } from '@/hooks/use-app-state';
import Tag from '@/pages/app/components/Tag';
import colors from '@/styles/colors';
import { IAttribut } from '@/types/attribut.model';
import { FeatureSlug } from '@/types/feature-slugs.generated';
import { IShift } from '@/types/shift.model';
import { ISkill } from '@/types/skill.model';
import { hasFeature, minutesToHoursAndOrMinutes } from '@/utils';
import { Button, Tooltip } from 'antd';
import moment from 'moment/moment';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

export const useScheduleTable = (renderShiftType: (shift: IShift) => JSX.Element) => {
  const [columns, setColumns] = useState<any[]>([]);
  const { t } = useTranslation();
  const { features, featuresContext, activeDepartment } = useAppState();

  useEffect(() => {
    setColumns([
      {
        dataIndex: 'week',
        title: t('GLOBAL.WEEK'),
        render: (text: string, record: IShift) => {
          return (
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <span style={{ marginRight: 10 }}>{moment.unix(record.start!).week()}</span>
              {renderShiftType(record)}
            </div>
          );
        },
      },
      {
        dataIndex: 'start',
        title: t('GLOBAL.DATE'),
        render: (text: string, record: IShift) => {
          return moment.unix(record.start!).format('dddd LL');
        },
      },
      {
        dataIndex: 'hours',
        title: t('GLOBAL.DATE'),
        render: (text: string, record: IShift) => {
          return t('GLOBAL.FROM_HOUR_TO_HOUR_SHORT', {
            hour1: moment.unix(record.start!).format('HH:mm'),
            hour2: moment.unix(record.end!).format('HH:mm'),
          }).toLocaleLowerCase();
        },
      },
      {
        dataIndex: 'break',
        title: t('GLOBAL.BREAKS'),
        render: (text: string, record: IShift) => {
          const { pause } = record;
          const pauseDurationInMinutes = moment.duration(pause!.paid! + pause!.unpaid!, 'seconds').asMinutes();
          return minutesToHoursAndOrMinutes(pauseDurationInMinutes);
        },
      },
      ...(hasFeature(features, FeatureSlug.SECTIONS)
        ? [
            {
              dataIndex: 'section',
              title: t('GLOBAL.SECTION'),
              width: 180,
              render: (text: any, record: any) => {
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
              },
            },
          ]
        : []),
      ...(hasFeature(features, FeatureSlug.SKILLS)
        ? [
            {
              dataIndex: 'skills',
              title: t('GLOBAL.SKILLS'),
              width: 180,
              render: (text: any, record: any) => {
                const skills = record.skills;
                const skillsLength = skills?.length || 0;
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
              },
            },
          ]
        : []),
      {
        dataIndex: 'attributes',
        title: t('GLOBAL.ATTRIBUTES'),
        width: 180,
        render: (text: any, record: any) => {
          const { attributes } = record;
          const attributesLength = attributes?.length || 0;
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
        },
      },
      {
        dataIndex: 'actions',
        title: t('GLOBAL.ACTIONS'),
        render: (text: any, record: IShift) => {
          return (
            <Link
              to={`/app/hours/manage/${
                activeDepartment?.scheduleParams?.default_schedule_view == 'ops'
                  ? 'operational'
                  : activeDepartment?.scheduleParams?.default_schedule_view
              }/${moment.unix(record.start!).format('YYYY-MM-DD')}`}
              className="green"
            >
              <Button type="primary">{t('GLOBAL.SEE')}</Button>
            </Link>
          );
        },
      },
    ]);
  }, [features, activeDepartment]);

  return { columns };
};
