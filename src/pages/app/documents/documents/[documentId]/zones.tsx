import ZonedTemplateEditor from '@/pages/app/documents/components/zoned-editor/zoned-template-editor';
import { V4DocumentZone } from '@/pages/app/documents/types/zones.types';
import { Alert, Button, Spin } from 'antd';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory, useParams } from 'react-router-dom';
import styled from 'styled-components';
import { useDocumentVariables } from '../hooks/use-document-variables';
import { useDocumentZones } from '../hooks/use-document-zones';

type Props = {
  className?: string;
};

const DocumentZones: React.FC<Props> = ({ className }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const history = useHistory();
  const { documentId } = useParams<{ documentId: string }>();
  const { document, sourceImages, loading, saveZones, saving } = useDocumentZones(documentId);
  const { documentVariables } = useDocumentVariables();

  const [zones, setZones] = useState<V4DocumentZone[]>([]);
  const [initialised, setInitialised] = useState(false);

  useEffect(() => {
    if (document && !initialised) {
      setZones(document.zones || []);
      setInitialised(true);
    }
  }, [document, initialised]);

  if (loading || !document) {
    return <Spin style={{ display: 'block', margin: '80px auto' }} />;
  }

  if (document.type !== 'zoned') {
    return (
      <div className={className}>
        <Alert type="warning" message={t('documents.zones.html-not-supported')} showIcon />
        <Button onClick={() => history.push(`/app/documents/documents/${documentId}`)} style={{ marginTop: 16 }}>
          {t('GLOBAL.BACK')}
        </Button>
      </div>
    );
  }

  if (sourceImages.length === 0) {
    return (
      <div className={className}>
        <Spin style={{ display: 'block', margin: '80px auto' }} tip={t('documents.zones.generating-previews')} />
      </div>
    );
  }

  return (
    <div className={className}>
      <header>
        <h2>
          {t('documents.zones.editor-title')} — {document.title || documentId}
        </h2>
        <Button type="primary" loading={saving} onClick={() => saveZones(zones)}>
          {t('documents.zones.save')}
        </Button>
        <Button onClick={() => history.push(`/app/documents/documents/${documentId}`)}>{t('GLOBAL.BACK')}</Button>
      </header>
      <ZonedTemplateEditor images={sourceImages} zones={zones} variables={documentVariables} onZonesChange={setZones} />
    </div>
  );
};

export default styled(DocumentZones)`
  padding: 16px;

  header {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 12px;

    h2 {
      flex: 1;
      margin: 0;
      font-size: 18px;
    }
  }
`;
