import colors from '@/styles/colors';
import { Alert, Button, Tooltip } from 'antd';
import _ from 'lodash';
import React, { FC } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { V4ProfileEblox } from '../types/profile.types';

type RequirementLocation = 'profile' | 'address' | 'tab' | 'hr' | 'settings' | 'support' | 'other';

const LOCATIONS: RequirementLocation[] = ['profile', 'address', 'tab', 'hr', 'settings', 'support', 'other'];

const LOCATION_BY_REQUIREMENT: Record<string, RequirementLocation> = {
  firstName: 'profile',
  lastName: 'profile',
  birthDate: 'profile',
  birthPlace: 'profile',
  nationalNumber: 'profile',
  gender: 'profile',
  nationality: 'profile',
  birthCountry: 'profile',
  email: 'profile',
  phone: 'profile',
  iban: 'profile',
  'address.street': 'address',
  'address.houseNumber': 'address',
  'address.zipCode': 'address',
  'address.city': 'address',
  'address.countryCode': 'address',
  branchNumber: 'tab',
  hourlyWage: 'hr',
  groupNumber: 'settings',
  'settings.department': 'settings',
  'settings.company': 'support',
  'settings.employmentContract': 'support',
  'settings.departureReason': 'support',
  restaurantLanguage: 'other',
};

type MissingRequirementsProps = {
  exportStatus: V4ProfileEblox['export'];
  canOpenHr: boolean;
  canOpenSettings: boolean;
  onOpenProfile: () => void;
  onOpenHr: () => void;
  onOpenSettings: () => void;
  className?: string;
};

const MissingRequirements: FC<MissingRequirementsProps> = ({
  exportStatus,
  canOpenHr,
  canOpenSettings,
  onOpenProfile,
  onOpenHr,
  onOpenSettings,
  className,
}) => {
  const { t } = useTranslation();

  if (exportStatus.exportable) {
    return (
      <div className={`${className} exportable`}>
        <Alert banner type="success" message={t('users.profile.eblox.exportable')} />
      </div>
    );
  }

  const requirementsByLocation = _.groupBy(
    exportStatus.missingRequirements,
    (requirement) => LOCATION_BY_REQUIREMENT[requirement] ?? 'other',
  );

  const actions: Partial<Record<RequirementLocation, { label: string; onClick: () => void }>> = {
    profile: { label: t('users.profile.eblox.actions.profile'), onClick: onOpenProfile },
    address: { label: t('users.profile.eblox.actions.profile'), onClick: onOpenProfile },
    ...(canOpenHr ? { hr: { label: t('users.profile.eblox.actions.hr'), onClick: onOpenHr } } : {}),
    ...(canOpenSettings
      ? { settings: { label: t('users.profile.eblox.actions.settings'), onClick: onOpenSettings } }
      : {}),
  };

  const requirementLabel = (requirement: string) =>
    LOCATION_BY_REQUIREMENT[requirement]
      ? t(`users.profile.eblox.requirements.${_.kebabCase(requirement)}`)
      : requirement;

  return (
    <div className={className}>
      <Alert
        banner
        type="warning"
        message={t('users.profile.eblox.not-exportable')}
        description={t('users.profile.eblox.missing-count', { count: exportStatus.missingRequirements.length })}
      />
      <ul className="locations">
        {LOCATIONS.filter((location) => requirementsByLocation[location]?.length).map((location) => {
          const action = actions[location];

          return (
            <li key={location}>
              <div className="location">
                <span className="location-name">{t(`users.profile.eblox.fix-in.${location}`)}</span>
                {action && (
                  <Tooltip title={action.label}>
                    <Button
                      type="link"
                      size="small"
                      className="action"
                      aria-label={action.label}
                      onClick={action.onClick}
                    >
                      <i className="icon-edit" />
                    </Button>
                  </Tooltip>
                )}
              </div>
              <div className="requirements">
                {requirementsByLocation[location].map((requirement) => (
                  <span key={requirement} className="requirement">
                    {requirementLabel(requirement)}
                  </span>
                ))}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

const MissingRequirementsStyled = styled(MissingRequirements)`
  margin-bottom: 25px;
  border: 1px solid ${colors.orangeLight};
  border-radius: 10px;
  overflow: hidden;

  .ant-alert {
    padding: 15px 20px;
  }

  .locations {
    margin: 0;
    padding: 15px 20px;
    list-style: none;

    li + li {
      margin-top: 15px;
    }
  }

  .location {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-bottom: 8px;
  }

  .location-name {
    font-weight: 500;
  }

  .action {
    height: auto;
    padding: 0;
  }

  .requirements {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .requirement {
    padding: 2px 8px;
    border-radius: 4px;
    background-color: ${colors.blueExtraLight};
    font-weight: 500;
  }

  &.exportable {
    border-color: ${colors.greenLight};

    .ant-alert {
      padding: 12px 20px;
    }
  }
`;

export default MissingRequirementsStyled;
