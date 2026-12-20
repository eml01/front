import { openAiAgent } from '@/components/ai-agent/events';
import AiButton from '@/components/button-ai';
import { AiIcon } from '@/components/custom-icons/AiIcon';
import Icon from '@/components/icon/Icon';
import colors from '@/styles/colors';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

interface Props {
  className?: string;
}

/**
 * Le Copilot Opérationnel a été fusionné dans l'Assistant IA (panneau Shyftie, icône "?" du header).
 * La page reste accessible en lecture pour les rapports déjà générés, ce bandeau explique où est
 * passé le Copilot et renvoie directement vers l'Assistant.
 */
const AssistantNotice: React.FC<Props> = ({ className }) => {
  const { t } = useTranslation();

  const onOpenAssistant = () => {
    openAiAgent('assistant');
  };

  const capabilities: { icon: any; key: string }[] = [
    { icon: ['fas', 'chart-line'], key: 'ANALYSE' },
    { icon: ['fas', 'users'], key: 'TEAM' },
    { icon: ['fas', 'list-check'], key: 'ACTIONS' },
    { icon: ['fas', 'circle-check'], key: 'COMPLIANCE' },
  ];

  return (
    <div className={className}>
      <div className="notice__head">
        <span className="notice__badge">
          <AiIcon gradient style={{ width: 20, height: 20, minWidth: 20, minHeight: 20 }} />
        </span>
        <div className="notice__headings">
          <h3>{t('AI_REPORTS.ASSISTANT_NOTICE.TITLE')}</h3>
          <p>{t('AI_REPORTS.ASSISTANT_NOTICE.INTRO')}</p>
        </div>
      </div>

      <p className="notice__lead">{t('AI_REPORTS.ASSISTANT_NOTICE.LEAD')}</p>

      <ul className="notice__capabilities">
        {capabilities.map(({ icon, key }) => (
          <li key={key}>
            <Icon icon={icon} />
            <span>
              <strong>{t(`AI_REPORTS.ASSISTANT_NOTICE.CAPABILITIES.${key}.TITLE`)}</strong>
              {t(`AI_REPORTS.ASSISTANT_NOTICE.CAPABILITIES.${key}.TEXT`)}
            </span>
          </li>
        ))}
      </ul>

      <div className="notice__footer">
        <AiButton title={t('AI_REPORTS.ASSISTANT_NOTICE.CTA')} onClick={onOpenAssistant} size="small" />
        <span className="notice__hint">
          <Icon icon={['far', 'circle-question']} />
          {t('AI_REPORTS.ASSISTANT_NOTICE.HINT')}
        </span>
      </div>
    </div>
  );
};

export default styled(AssistantNotice)`
  position: relative;
  /*
   * 30px de respiration entre la box et les bords de la carte, gauche alignée sur le titre.
   * Le bas est un padding du conteneur de page : .container de ContainerView n'a ni padding ni
   * bordure, un margin-bottom ici s'échapperait par margin collapsing et tomberait hors de la carte.
   */
  margin: 0 30px;
  padding: 30px 32px;
  border-radius: 8px;
  background: linear-gradient(#fff, #fff) padding-box, linear-gradient(120deg, #3f83f4, #d82f9a) border-box;
  border: 2px solid transparent;
  box-shadow: 0 2px 6px rgba(106, 130, 251, 0.1);

  .notice__head {
    display: flex;
    align-items: flex-start;
    gap: 12px;
  }

  .notice__badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    min-width: 36px;
    height: 36px;
    border-radius: 50%;
    background: rgba(106, 130, 251, 0.1);
  }

  .notice__headings {
    h3 {
      margin: 0 0 2px;
      font-size: 16px;
      font-weight: 700;
      color: ${colors.blue};
    }

    p {
      margin: 0;
      color: #5b6b82;
      font-size: 13px;
    }
  }

  .notice__lead {
    margin: 14px 0 12px;
    color: #2f3e53;
    font-size: 14px;
    line-height: 1.5;
  }

  .notice__capabilities {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px 24px;
    margin: 0;
    padding: 0;
    list-style: none;

    li {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      color: #2f3e53;
      font-size: 13px;
      line-height: 1.5;

      svg {
        margin-top: 3px;
        color: #6a82fb;
      }

      strong {
        display: block;
        color: #142a4c;
      }
    }
  }

  .notice__footer {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 12px;
    margin-top: 18px;
  }

  .notice__hint {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: #5b6b82;
    font-size: 13px;

    svg {
      color: #6a82fb;
    }
  }

  @media screen and (max-width: 900px) {
    .notice__capabilities {
      grid-template-columns: minmax(0, 1fr);
    }
  }
`;
