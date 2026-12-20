import Icon from '@/components/icon/Icon';
import { humanize } from '@/pages/app/team/recruitment/utils';
import { EmailTemplate } from '@/pages/app/team/recruitment/types';
import { Panel } from '@/pages/app/team/recruitment/components';
import colors from '@/styles/colors';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

type Props = {
  templates: EmailTemplate[];
  selectedKey?: string;
  keyOf: (tpl: EmailTemplate) => string;
  onSelect: (key: string) => void;
  onCreate: () => void;
  className?: string;
};

const EmailTemplateList: React.FC<Props> = ({ templates, selectedKey, keyOf, onSelect, onCreate, className }) => {
  const { t } = useTranslation('recruitment');
  return (
    <div className={className}>
      <Panel padding={8}>
        <button type="button" className="create-item" onClick={onCreate}>
          <span className="create-icon">
            <Icon icon={['fas', 'plus']} />
          </span>
          <span className="create-text">{t('SETTINGS.EMAIL_TEMPLATES.NEW')}</span>
        </button>
        {templates.map((tpl) => {
          const active = keyOf(tpl) === selectedKey;
          return (
            <div
              className={`list-item${active ? ' active' : ''}`}
              key={keyOf(tpl)}
              onClick={() => onSelect(keyOf(tpl))}
            >
              <Icon icon={['fas', 'envelope']} className={`list-item-icon${active ? ' active' : ''}`} />
              <span className="list-item-text">
                {/* One localized label: the English technical name only
                    duplicated it. Custom templates keep their own name. */}
                <div className={`list-item-name${active ? ' active' : ''}`}>
                  {tpl.type === 'custom'
                    ? tpl.name
                    : t(`EMAIL_TEMPLATE_TYPE.${tpl.type.toUpperCase()}`, humanize(tpl.type))}
                </div>
              </span>
              <span
                className={`status-dot${tpl.isActive ? ' on' : ''}`}
                title={tpl.isActive ? t('COMMON.ACTIVE') : t('COMMON.INACTIVE')}
              />
            </div>
          );
        })}
      </Panel>
    </div>
  );
};

const EmailTemplateListStyled = styled(EmailTemplateList)`
  width: 260px;
  flex-shrink: 0;

  .create-item {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    padding: 9px 12px;
    margin-bottom: 8px;
    border: 1px dashed ${colors.green};
    border-radius: 8px;
    background: ${colors.greenExtraLight};
    color: ${colors.green};
    font-family: inherit;
    font-weight: 600;
    font-size: 13px;
    text-align: left;
    cursor: pointer;
    transition: background 0.15s ease;

    &:hover {
      background: ${colors.greenLight};
    }
  }

  .create-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    border-radius: 6px;
    background: ${colors.green};
    color: #fff;
    font-size: 12px;
    flex-shrink: 0;
  }

  .list-item {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px 12px;
    cursor: pointer;
    border-radius: 8px;
    margin-bottom: 2px;
    background: transparent;

    &.active {
      background: ${colors.blueExtraLight};
    }
  }

  .list-item-icon {
    color: ${colors.grey};

    &.active {
      color: ${colors.blue};
    }
  }

  .list-item-text {
    min-width: 0;
  }

  .list-item-name {
    font-weight: 500;
    color: ${colors.blue};

    &.active {
      font-weight: 700;
    }
  }

  .list-item-type {
    font-size: 11px;
    color: ${colors.grey};
  }

  .status-dot {
    margin-left: auto;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    flex-shrink: 0;
    background: ${colors.greyLight};

    &.on {
      background: ${colors.green};
    }
  }
`;

export default EmailTemplateListStyled;
