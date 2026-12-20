import React from 'react';
import { Avatar, Button, Space, Tag, Tooltip } from 'antd';
import { useTranslation } from 'react-i18next';
import colors from '@/styles/colors';
import { AlignType } from '@/types/alignType.model';
import { ExternalToken } from '../types';
import Icon from '@/components/icon/Icon';

const MAX_TAGS = 3;

type UseExternalTokensTableArgs = {
  revoking: boolean;
  onRevoke: (token: ExternalToken) => void;
};

export const useExternalTokensTable = ({ revoking, onRevoke }: UseExternalTokensTableArgs) => {
  const { t } = useTranslation();

  const columns = [
    {
      title: t('settings.external-tokens.columns.team'),
      dataIndex: ['team', 'name'],
      render: (_: string, record: ExternalToken) => (
        <Space size="small" align="center">
          <Avatar
            src={record.team?.logoPath || undefined}
            size={36}
            shape="square"
            style={{ background: colors.blueLight, color: colors.green, fontWeight: 600 }}
          >
            {record.team?.name?.[0]?.toUpperCase()}
          </Avatar>
          <div>
            <div style={{ fontWeight: 600 }}>{record.team?.name}</div>
            {record.team?.website && (
              <a
                href={record.team.website}
                target="_blank"
                rel="noopener noreferrer"
                style={{ fontSize: 12, color: colors.grey }}
              >
                {record.team.website}
              </a>
            )}
          </div>
        </Space>
      ),
    },
    {
      title: t('settings.external-tokens.columns.contact'),
      dataIndex: ['team', 'contactEmail'],
      render: (email: string | null) =>
        email ? (
          <a href={`mailto:${email}`} style={{ color: colors.green }}>
            {email}
          </a>
        ) : (
          '-'
        ),
    },
    {
      title: t('settings.external-tokens.columns.access'),
      dataIndex: 'readonly',
      render: (readonly: boolean) => (
        <Tag color={readonly ? 'blue' : 'green'}>
          {readonly ? t('settings.external-tokens.access.read-only') : t('settings.external-tokens.access.read-write')}
        </Tag>
      ),
    },
    {
      title: t('settings.external-tokens.columns.abilities'),
      dataIndex: 'abilities',
      render: (abilities: string[]) => {
        const visible = abilities.slice(0, MAX_TAGS);
        const hidden = abilities.slice(MAX_TAGS);
        return (
          <Space size={[2, 5]} wrap>
            {visible.map((ability) => (
              <Tag key={ability} style={{ marginRight: 0 }}>
                {ability}
              </Tag>
            ))}
            {hidden.length > 0 && (
              <Tooltip title={hidden.join(', ')}>
                <Tag style={{ marginRight: 0 }}>+{hidden.length}</Tag>
              </Tooltip>
            )}
          </Space>
        );
      },
    },
    {
      title: t('settings.external-tokens.columns.departments'),
      dataIndex: 'departments',
      render: (departments: ExternalToken['departments']) => {
        const visible = departments.slice(0, MAX_TAGS);
        const hidden = departments.slice(MAX_TAGS);
        return (
          <Space size={[2, 5]} wrap>
            {visible.map((d) => (
              <Tooltip key={d.id} title={d.shortcode}>
                <Tag style={{ marginRight: 0 }}>{d.company}</Tag>
              </Tooltip>
            ))}
            {hidden.length > 0 && (
              <Tooltip title={hidden.map((d) => d.company).join(', ')}>
                <Tag style={{ marginRight: 0 }}>+{hidden.length}</Tag>
              </Tooltip>
            )}
          </Space>
        );
      },
    },
    {
      title: t('GLOBAL.ACTIONS'),
      dataIndex: 'actions',
      align: 'right' as AlignType,
      render: (_: string, record: ExternalToken) => (
        <Button disabled={revoking} onClick={() => onRevoke(record)} type={'text'}>
          <Icon icon={['fas', 'trash-can']} color={colors.red} />
        </Button>
      ),
    },
  ];

  return { columns };
};
