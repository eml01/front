import { V4DocumentVariables } from '@/pages/app/documents/types/index.types';
import {
  findVariableLabel,
  isImageZone,
  V4DocumentZone,
  V4DocumentZoneAlign,
  V4DocumentZoneRecipientRole,
} from '@/pages/app/documents/types/zones.types';
import { Button, Checkbox, Input, InputNumber, Select } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

type Props = {
  className?: string;
  zone: V4DocumentZone | null;
  variables: V4DocumentVariables | null;
  onChange: (changes: Partial<V4DocumentZone>) => void;
  onDelete: () => void;
};

const ROLES: V4DocumentZoneRecipientRole[] = ['signer', 'admin'];
const ALIGNS: V4DocumentZoneAlign[] = ['left', 'center', 'right'];

const ZoneProperties: React.FC<Props> = ({ className, zone, variables, onChange, onDelete }) => {
  const { t } = useTranslation();

  if (!zone) {
    return (
      <div className={className}>
        <h4>{t('documents.zones.properties-title')}</h4>
        <p className="hint">{t('documents.zones.no-selection')}</p>
      </div>
    );
  }

  const imageZone = isImageZone(zone.type);

  const groupLabel = (key: string): string => {
    switch (key) {
      case 'account':
        return t('GLOBAL.ACCOUNT');
      case 'department':
        return t('GLOBAL.DEPARTMENT');
      case 'user_general':
        return t('DOCUMENTS.VARIABLES.CATEGORIES.USER_DEFAULT');
      case 'user_custom':
        return t('DOCUMENTS.VARIABLES.CATEGORIES.USER_CUSTOM');
      case 'document':
        return t('GLOBAL.DOCUMENT');
      default:
        return key;
    }
  };

  return (
    <div className={className}>
      <h4>{t('documents.zones.properties-title')}</h4>

      <div className="property">
        <label>{t('documents.zones.zone-type')}</label>
        <div className="type-value">
          {findVariableLabel(variables, zone.dataKey) || t(`documents.zones.types.${zone.type}`)}
        </div>
      </div>

      {zone.dataKey ? (
        <div className="property">
          <p className="auto-filled-hint">{t('documents.zones.auto-filled-hint')}</p>
        </div>
      ) : (
        <div className="property">
          <label>{t('documents.zones.recipient-role')}</label>
          <Select
            value={zone.recipientRole === 'system' ? undefined : zone.recipientRole}
            placeholder={t('documents.zones.roles.signer')}
            onChange={(recipientRole: V4DocumentZoneRecipientRole) => onChange({ recipientRole })}
            optionLabelProp="label"
            getPopupContainer={(trigger) => trigger.parentElement || document.body}
            dropdownMatchSelectWidth={280}
            style={{ width: '100%' }}
          >
            {ROLES.map((role) => (
              <Select.Option key={role} value={role} label={t(`documents.zones.roles.${role}`)}>
                <div className="role-option">
                  <span className="role-label">{t(`documents.zones.roles.${role}`)}</span>
                  <span className="role-desc">{t(`documents.zones.roles-desc.${role}`)}</span>
                </div>
              </Select.Option>
            ))}
          </Select>
        </div>
      )}

      {!imageZone && (
        <div className="property">
          <label>{t('documents.zones.data-key')}</label>
          <Select
            value={zone.dataKey || undefined}
            onChange={(dataKey: string) =>
              onChange({
                dataKey: dataKey || null,
                recipientRole: dataKey ? 'system' : 'signer',
              })
            }
            allowClear
            showSearch
            optionFilterProp="children"
            style={{ width: '100%' }}
            placeholder={t('documents.zones.data-key-placeholder')}
          >
            {variables &&
              Object.keys(variables).map((group) => (
                <Select.OptGroup key={group} label={groupLabel(group)}>
                  {Object.keys(variables[group as keyof V4DocumentVariables] || {}).map((key) => (
                    <Select.Option key={key} value={key}>
                      {variables[group as keyof V4DocumentVariables][key]}
                    </Select.Option>
                  ))}
                </Select.OptGroup>
              ))}
          </Select>
        </div>
      )}

      {!imageZone && (
        <div className="property">
          <label>{t('documents.zones.default-value')}</label>
          <Input
            value={zone.defaultValue || ''}
            onChange={(event) => onChange({ defaultValue: event.target.value || null })}
          />
        </div>
      )}

      {!imageZone && (
        <div className="property inline">
          <div>
            <label>{t('documents.zones.align')}</label>
            <Select
              value={zone.align || 'left'}
              onChange={(align: V4DocumentZoneAlign) => onChange({ align })}
              style={{ width: '100%' }}
            >
              {ALIGNS.map((align) => (
                <Select.Option key={align} value={align}>
                  {t(`documents.zones.aligns.${align}`)}
                </Select.Option>
              ))}
            </Select>
          </div>
          <div>
            <label>{t('documents.zones.font-size')}</label>
            <InputNumber
              min={4}
              max={96}
              value={zone.fontSize || undefined}
              onChange={(fontSize) => onChange({ fontSize: fontSize ? Number(fontSize) : null })}
              style={{ width: '100%' }}
            />
          </div>
        </div>
      )}

      {zone.type === 'signature' && (
        <div className="property">
          <Checkbox
            checked={!!zone.meta?.show_name}
            onChange={(event) => onChange({ meta: { ...(zone.meta || {}), show_name: event.target.checked } })}
          >
            {t('documents.zones.show-name-under-signature')}
          </Checkbox>
        </div>
      )}

      {(imageZone || !zone.dataKey) && (
        <div className="property">
          <Checkbox checked={zone.required} onChange={(event) => onChange({ required: event.target.checked })}>
            {t('documents.zones.required')}
          </Checkbox>
        </div>
      )}

      <Button danger block onClick={onDelete}>
        {t('documents.zones.delete-zone')}
      </Button>
    </div>
  );
};

export default styled(ZoneProperties)`
  width: 280px;
  flex-shrink: 0;
  padding: 12px;
  border-left: 1px solid #e8e8e8;
  overflow-y: auto;

  h4 {
    margin-bottom: 12px;
  }

  .hint {
    font-size: 12px;
    color: #8c8c8c;
  }

  .auto-filled-hint {
    font-size: 12px;
    color: #00753a;
    background: rgba(0, 166, 81, 0.08);
    border: 1px solid rgba(0, 166, 81, 0.25);
    border-radius: 4px;
    padding: 8px 10px;
    margin: 0;
    line-height: 1.4;
  }

  .role-option {
    display: flex;
    flex-direction: column;
    line-height: 1.3;
    white-space: normal;
  }

  .role-option .role-label {
    font-weight: 500;
  }

  .role-option .role-desc {
    font-size: 12px;
    color: #8c8c8c;
  }

  .property {
    margin-bottom: 12px;

    label:not(.ant-checkbox-wrapper) {
      display: block;
      font-size: 12px;
      color: #595959;
      margin-bottom: 4px;
    }

    .ant-checkbox-wrapper {
      display: flex;
      align-items: center;
      margin-bottom: 0;
    }

    .type-value {
      font-weight: 600;
    }

    &.inline {
      display: flex;
      gap: 8px;

      > div {
        flex: 1;
      }
    }
  }
`;
