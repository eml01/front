import { openAiAgent } from '@/components/ai-agent/events';
import Icon from '@/components/icon/Icon';
import { useAppState } from '@/hooks/use-app-state';
import { IDepartment } from '@/types/department.model';
import { FeatureSlug } from '@/types/feature-slugs.generated';
import { hasFeature } from '@/utils';
import { Menu } from 'antd';
import { Crisp } from 'crisp-sdk-web';
import React from 'react';
import { useTranslation } from 'react-i18next';
interface Props {
  department?: IDepartment;
  openSupport: () => void;
}

const MenuHelp: React.FC<Props> = (props) => {
  const { department, openSupport, ...otherProps } = props;
  const { features } = useAppState();
  const { t } = useTranslation(undefined, { useSuspense: true });

  const openChat = (e: any) => {
    if (process.env.REACT_APP_CRISP_WEBSITE_ID) {
      Crisp.chat.show();
      Crisp.chat.open();
    }
  };

  const handleAiAgentClick = () => {
    openAiAgent();
  };

  // Proper gradient text effect for AI label
  const aiGradient = 'linear-gradient(135deg, #6a82fb 0%, #fc5c7d 100%)';

  const aiLabelStyle: React.CSSProperties = {
    fontWeight: 700,
    background: aiGradient,
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    backgroundClip: 'text',
    color: 'transparent',
    display: 'inline-block',
  };

  return (
    <Menu style={{ maxHeight: 'calc(100vh - 80px - var(--v4-banner, 0px))', overflowY: 'auto' }} {...otherProps}>
      {hasFeature(features, FeatureSlug.AI_SHYFTIE) && (
        <Menu.Item key="ai-agent" onClick={handleAiAgentClick} className="menu_help_ai_agent">
          <Icon icon={['fas', 'robot']} style={{ color: '#6a82fb' }} />
          <strong style={aiLabelStyle}>{t('MENU.HELP.ASK_AI')}</strong>
        </Menu.Item>
      )}
      <Menu.Item key="support" onClick={openSupport} className="menu_help_support">
        &#x2753; {t('MENU.HELP.SUPPORT')}
      </Menu.Item>
      {hasFeature(features, FeatureSlug.SUPPORT_CHAT) && (
        <Menu.Item key="chat" onClick={openChat} className="menu_help_chat">
          &#x1F4AC; {t('MENU.HELP.CHAT')}
        </Menu.Item>
      )}
      {(department?.userLanguageCode == 'fr' || department?.userLanguageCode == 'nl') && (
        <Menu.Item
          key="new"
          onClick={() => {
            if (department?.userLanguageCode == 'fr') {
              window.open(
                'https://www.notion.so/shyfter/Quoi-de-neuf-sur-Shyfter-3d85b835f4444550b582a10e8325f585?source=copy_link',
                '_blank',
              );
            }
            if (department?.userLanguageCode == 'nl') {
              window.open(
                'https://www.notion.so/36736500a4644a618caa821f6300fdbf?v=35303b45190648b8ab170b077567c800&source=copy_link',
                '_blank',
              );
            }
          }}
          className="menu_help_chat"
        >
          🚀 {t('MENU.HELP.WHATS_NEW')}
        </Menu.Item>
      )}
    </Menu>
  );
};

export default MenuHelp;
