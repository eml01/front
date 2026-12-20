import Icon from '@/components/icon/Icon';
import { ApplicationDocument, ApplicationProfile } from '@/pages/app/team/recruitment/types';
import colors from '@/styles/colors';
import rc from '@/pages/app/team/recruitment/styles/tokens';
import { Divider } from 'antd';
import moment from 'moment';
import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { TabPaneStyled } from './drawerTabShared';

export const DocumentsTab: React.FC<{ app: ApplicationProfile; onDownload: (doc: ApplicationDocument) => void }> = ({
  app,
  onDownload,
}) => {
  const { t } = useTranslation('recruitment');
  const docs = app.documents;

  const { current, groups } = useMemo(() => {
    const cur = docs.filter((d) => d.isCurrentApplication);
    const grouped = new Map<string, { label: string; docs: ApplicationDocument[] }>();
    docs
      .filter((d) => !d.isCurrentApplication)
      .forEach((d) => {
        const key = d.applicationId ?? 'unknown';
        const label = d.applicationJobTitle
          ? `${d.applicationJobTitle}${
              d.applicationAppliedAt
                ? ` — ${t('DRAWER.APPLIED_ON', { date: moment(d.applicationAppliedAt).format('LL') })}`
                : ''
            }`
          : t('DRAWER.OTHER_APPLICATION');
        if (!grouped.has(key)) grouped.set(key, { label, docs: [] });
        grouped.get(key)!.docs.push(d);
      });
    return { current: cur, groups: grouped };
  }, [docs, t]);

  const docRow = (d: ApplicationDocument) => {
    const isPdf = d.name.toLowerCase().endsWith('.pdf');
    return (
      <div
        className="doc-card"
        key={d.id}
        role="button"
        tabIndex={0}
        onClick={() => onDownload(d)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') onDownload(d);
        }}
      >
        <Icon icon={['fas', isPdf ? 'file-pdf' : 'file-lines']} className={`doc-icon${isPdf ? ' pdf' : ''}`} />
        <div className="flex1">
          <div className="doc-name">{d.name}</div>
          <div className="doc-meta">{t('DRAWER.RECEIVED_AGO', { time: moment(d.uploadedAt).fromNow() })}</div>
        </div>
        <span className="doc-open">{t('DRAWER.OPEN_DOC')}</span>
      </div>
    );
  };

  return (
    <DocumentsTabStyled>
      {docs.length === 0 && <div className="empty-hint">{t('DRAWER.EMPTY.DOCUMENTS')}</div>}
      {current.length > 0 && (
        <div className="group">
          <div className="group-heading">{t('DRAWER.THIS_APPLICATION')}</div>
          {current.map(docRow)}
        </div>
      )}
      {Array.from(groups.entries()).map(([key, g]) => (
        <div className="group" key={key}>
          <Divider className="group-divider" orientation="left" plain>
            <span className="small-muted">{g.label}</span>
          </Divider>
          {g.docs.map(docRow)}
        </div>
      ))}
    </DocumentsTabStyled>
  );
};

const DocumentsTabStyled = styled(TabPaneStyled)`
  .doc-card {
    display: flex;
    align-items: center;
    gap: 14px;
    border: 1px solid ${rc.line};
    border-radius: 14px;
    padding: 16px 18px;
    margin-bottom: 12px;
    background: #fff;
    cursor: pointer;

    &:hover {
      border-color: ${rc.teal};
    }
  }

  .doc-icon {
    color: ${rc.textMuted};
    font-size: 22px;

    &.pdf {
      color: ${rc.red};
    }
  }

  .doc-name {
    font-size: 13.5px;
    font-weight: 700;
    color: ${rc.text};
    word-break: break-word;
  }

  .doc-meta {
    color: ${rc.textFaint};
    font-size: 13.5px;
    margin-top: 2px;
  }

  .doc-open {
    font-size: 13.5px;
    font-weight: 700;
    color: ${rc.teal};
    cursor: pointer;
    flex: none;
  }

  .group {
    margin-bottom: 12px;
  }

  .group-heading {
    font-size: 11px;
    font-weight: 700;
    color: ${colors.grey};
    text-transform: uppercase;
    margin-bottom: 8px;
  }

  .group-divider {
    margin: 8px 0;
  }

  .small-muted {
    font-size: 13.5px;
    color: ${colors.grey};
  }
`;
