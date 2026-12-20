import colors from '@/styles/colors';
import { Spin, Tag, Typography } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { useMcpServers } from './hooks';

const { Paragraph } = Typography;

type McpProps = {
  className?: string;
};

const Mcp: React.FC<McpProps> = ({ className }) => {
  const { t } = useTranslation();
  const { servers, loading } = useMcpServers();

  return (
    <div className={className}>
      <h2>{t('settings.mcp.title')}</h2>
      <p className="description">{t('settings.mcp.description')}</p>
      <p className="description">{t('settings.mcp.per-user')}</p>
      <Spin spinning={loading}>
        <div className="servers">
          {servers?.map((server) => (
            <section className="content-wrapper" key={server.type}>
              <header>
                <h3>{server.name}</h3>
                <Tag>{server.type}</Tag>
              </header>
              <h4>{t('settings.mcp.connector-url')}</h4>
              <Paragraph keyboard copyable className="connector-url">
                {server.url}
              </Paragraph>
              <h4>{t('settings.mcp.setup')}</h4>
              <ol>
                {server.setup.map((step, index) => (
                  <li key={index}>{step}</li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      </Spin>
    </div>
  );
};

export default styled(Mcp)`
  .description {
    color: ${colors.grey};
    margin: 0;
  }

  .content-wrapper {
    background: white;
    padding: 25px;
    border-radius: 10px;
    margin-top: 25px;

    header {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 20px;

      h3 {
        margin: 0;
        font-size: 18px;
        font-weight: 600;
      }
    }

    h4 {
      color: ${colors.grey};
      font-size: 13px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.4px;
      margin-bottom: 8px;
    }

    .connector-url {
      font-size: 15px;
      margin-bottom: 25px;
      word-break: break-all;
    }

    ol {
      margin: 0;
      padding-left: 20px;

      li {
        margin-bottom: 10px;

        &:last-child {
          margin-bottom: 0;
        }
      }
    }
  }
`;
