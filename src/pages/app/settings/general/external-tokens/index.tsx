import TableView from '@/layouts/TableView';
import colors from '@/styles/colors';
import { message, Modal, Table } from 'antd';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import Header from './components/Header';
import { useExternalTokens, useExternalTokensTable, useRevokeExternalToken } from './hooks';
import { ExternalToken } from './types';

type ExternalTokensProps = {
  className?: string;
};

const ExternalTokens: React.FC<ExternalTokensProps> = ({ className }) => {
  const { t } = useTranslation();
  const { tokens, loading } = useExternalTokens();
  const { revokeToken, isLoading: revoking } = useRevokeExternalToken(() =>
    message.success(t('settings.external-tokens.revoke.success')),
  );
  const [searchTerm, setSearchTerm] = useState('');

  const filteredTokens = useMemo(() => {
    if (!tokens) return [];
    const term = searchTerm.trim().toLowerCase();
    if (!term) return tokens;
    return tokens.filter((token) => {
      const haystack = [
        token.team?.name,
        token.team?.contactEmail,
        token.team?.website,
        ...token.abilities,
        ...token.departments.flatMap((d) => [d.company, d.shortcode]),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(term);
    });
  }, [tokens, searchTerm]);

  const onWantToRevoke = (token: ExternalToken) => {
    Modal.confirm({
      title: t('settings.external-tokens.revoke.title'),
      className: 'modal-danger',
      icon: null,
      content: t('settings.external-tokens.revoke.content', { name: token.team?.name }),
      cancelText: t('GLOBAL.CANCEL'),
      okText: t('settings.external-tokens.revoke.confirm'),
      okType: 'danger',
      onOk: () => revokeToken(token.id),
    });
  };

  const { columns } = useExternalTokensTable({ revoking, onRevoke: onWantToRevoke });

  return (
    <div className={className}>
      <h2>{t('settings.external-tokens.title')}</h2>
      <span style={{ color: colors.grey }}>{t('settings.external-tokens.description')}</span>
      <div className="content-wrapper">
        <TableView>
          <Header disabled={loading} onSearchChange={(e) => setSearchTerm((e.target as HTMLInputElement).value)} />
          <Table
            loading={loading}
            dataSource={filteredTokens}
            columns={columns}
            rowKey="id"
            pagination={false}
            locale={{ emptyText: t('settings.external-tokens.empty') }}
          />
        </TableView>
      </div>
    </div>
  );
};

export default styled(ExternalTokens)`
  .content-wrapper {
    background: white;
    padding: 25px;
    border-radius: 10px;
    margin-top: 25px;
  }
`;
