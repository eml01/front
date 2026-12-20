import ZonedTemplateEditor from '@/pages/app/documents/components/zoned-editor/zoned-template-editor';
import { V4DocumentZone } from '@/pages/app/documents/types/zones.types';
import { Alert, Button, Spin } from 'antd';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory, useParams } from 'react-router-dom';
import styled from 'styled-components';
import { useDocumentVariables } from '../../hooks/use-document-variables';
import { useDocumentTemplateZones } from '../hooks/use-document-template-zones';

type Props = {
  className?: string;
};

const DocumentTemplateZones: React.FC<Props> = ({ className }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const history = useHistory();
  const { templateId } = useParams<{ templateId: string }>();
  const { documentTemplate, loading, saveZones, saving, convertToZoned, converting } = useDocumentTemplateZones(
    templateId,
  );
  const { documentVariables } = useDocumentVariables();

  const [zones, setZones] = useState<V4DocumentZone[]>([]);
  const [initialised, setInitialised] = useState(false);

  useEffect(() => {
    if (documentTemplate && !initialised) {
      setZones(documentTemplate.zones || []);
      setInitialised(true);
    }
  }, [documentTemplate, initialised]);

  if (loading || !documentTemplate) {
    return <Spin style={{ display: 'block', margin: '80px auto' }} />;
  }

  if (documentTemplate.type === 'html') {
    return (
      <div className={className}>
        <Alert type="warning" message={t('documents.zones.html-not-supported')} showIcon />
        <Button
          onClick={() => history.push(`/app/documents/documents/templates/${templateId}`)}
          style={{ marginTop: 16 }}
        >
          {t('GLOBAL.BACK')}
        </Button>
      </div>
    );
  }

  if (documentTemplate.type === 'upload') {
    return (
      <div className={className}>
        <div className="convert-card">
          <h2>{t('documents.zones.convert-title')}</h2>
          <p>{t('documents.zones.convert-description')}</p>
          <Button type="primary" loading={converting} onClick={() => convertToZoned()}>
            {t('documents.zones.convert-button')}
          </Button>
        </div>
      </div>
    );
  }

  if (!documentTemplate.images || documentTemplate.images.length === 0) {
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
          {t('documents.zones.editor-title')} — {documentTemplate.name}
        </h2>
        <Button type="primary" loading={saving} onClick={() => saveZones(zones)}>
          {t('documents.zones.save')}
        </Button>
        <Button onClick={() => history.push(`/app/documents/documents/templates/${templateId}`)}>
          {t('GLOBAL.BACK')}
        </Button>
      </header>
      <Alert
        type="info"
        showIcon
        style={{ marginBottom: 12 }}
        message={t(
          'documents.zones.template-edit-warning',
          "Les zones sont figées sur les documents déjà créés à partir de ce modèle. Vos modifications s'appliqueront aux prochains documents; pour un document déjà envoyé mais non signé, renvoyez-le ou utilisez « Resynchroniser les zones » sur le document.",
        )}
      />
      <ZonedTemplateEditor
        images={documentTemplate.images}
        zones={zones}
        variables={documentVariables}
        onZonesChange={setZones}
      />
    </div>
  );
};

export default styled(DocumentTemplateZones)`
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

  .convert-card {
    max-width: 520px;
    margin: 80px auto;
    padding: 32px;
    background: #fff;
    border: 1px solid #e8e8e8;
    border-radius: 6px;
    text-align: center;

    p {
      color: #595959;
      margin: 12px 0 24px;
    }
  }
`;
