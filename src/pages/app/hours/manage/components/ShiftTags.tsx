import React, { useContext } from 'react';
import { ISection } from '@/types/section.model';
import { ISkill } from '@/types/skill.model';
import styled from 'styled-components';
import { getContrast, isNullOrUndefined, lighten } from '@/utils';
import { PickerType } from '../redux/store';
import { ColoredShiftsTypes } from '@/types/department-settings.model';
import AppContext from '@/pages/app/context';
import ManagedAgencyBadges from '@/pages/app/components/ManagedAgencyBadges';

interface Props {
  className?: string;
  section: ISection | undefined;
  skills: ISkill[];
  style?: React.CSSProperties | undefined;
  picker: PickerType;
  schedule?: boolean;
  backgroundColor?: string;
  coloredShifts?: ColoredShiftsTypes | null;
  tags?: {
    id: string;
    color: string;
    label: string;
  }[];
  agencyIds?: string[];
}
const ShiftTags: React.FC<Props> = (props) => {
  const { className, section, skills, tags, agencyIds, style, picker, schedule, backgroundColor, coloredShifts } = props;
  const { state } = useContext(AppContext);
  const installedAgencies = state.installedAgencies || [];
  const visibleAgencies = (agencyIds || [])
    .map((id) => installedAgencies.find((a) => a.id === id))
    .filter((a): a is NonNullable<typeof a> => Boolean(a));

  return (
    <React.Fragment>
      {(skills.length > 0 || !!tags?.length || section || visibleAgencies.length > 0) && (
        <div className={className} style={{ ...style }}>
          {visibleAgencies.length > 0 && (
            <ManagedAgencyBadges agencies={visibleAgencies} size={16} style={{ marginLeft: 0 }} />
          )}
          {!isNullOrUndefined(section) && (
            <span
              className="tag square small dark-purple"
              key={`section_${section!.id}`}
              style={{
                backgroundColor: schedule ? section!.color : section!.background || '#000000',
                color: schedule ? getContrast(section!.color!) : section!.color || '#000000',
                wordWrap: 'break-word',
                width: picker == 'operational' ? '100%' : 'auto',
                borderRadius: picker == 'operational' ? 5 : undefined,
              }}
            >
              {section!.name || section!.section_name}
            </span>
          )}
          {skills &&
            skills.length > 0 &&
            skills.map((skill) => (
              <span
                className="tag small dark-blue"
                key={`skill_${skill.id}`}
                style={{
                  background:
                    coloredShifts && coloredShifts == ColoredShiftsTypes.SKILLS && backgroundColor && skill.background
                      ? lighten(skill.background, 50)
                      : schedule
                      ? skill.color
                        ? skill.color
                        : 'transparent'
                      : skill.background
                      ? skill.background
                      : '#000000',
                  color: schedule
                    ? skill.color
                      ? getContrast(skill.color)
                      : '#000000'
                    : skill.color
                    ? skill.color
                    : '#000000',
                  display: picker !== 'day' ? 'block' : 'inline-block',
                  marginBottom: picker !== 'day' ? '3px' : '0px',
                  marginTop: picker !== 'day' ? '3px' : '0px',
                  fontWeight: 'initial',
                  hyphens: 'auto',
                  width: picker == 'operational' ? '100%' : 'auto',
                }}
              >
                {skill.name || skill.skill_name}
              </span>
            ))}
          {tags?.map((t) => (
              <span
                className="tag small dark-blue"
                key={`tag_${t.id}`}
                style={{
                  color: t.color,
                  hyphens: 'auto',
                  fontWeight: 'bold',
                  background: "white",
                  border: `2px solid ${t.color}`,
                  marginTop: picker !== 'day' ? '3px' : '0px',
                  marginBottom: picker !== 'day' ? '3px' : '0px',
                  width: picker == 'operational' ? '100%' : 'auto',
                }}
              >
                {t.label}
              </span>
            ))}
        </div>
      )}
    </React.Fragment>
  );
};

const ShiftTagsStyled = styled(ShiftTags)`
  span:nth-of-type(n - 1) {
    margin-right: 5px;
  }
`;

export default ShiftTagsStyled;
