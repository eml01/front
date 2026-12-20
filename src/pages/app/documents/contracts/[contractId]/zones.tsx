import ZonedTemplateEditor from '@/pages/app/documents/components/zoned-editor/zoned-template-editor';
import { V4DocumentZone } from '@/pages/app/documents/types/zones.types';
import { Alert, Button, Spin } from 'antd';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory, useParams } from 'react-router-dom';
import styled from 'styled-components';
import { useContractVariables } from '../hooks/use-contract-variables';
import { useContractZones } from '../hooks/use-contract-zones';

type Props = {
  className?: string;
};

const ContractZones: React.FC<Props> = ({ className }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const history = useHistory();
  const { contractId } = useParams<{ contractId: string }>();
  const { contract, sourceImages, loading, saveZones, saving } = useContractZones(contractId);
  const { contractVariables } = useContractVariables();

  const [zones, setZones] = useState<V4DocumentZone[]>([]);
  const [initialised, setInitialised] = useState(false);

  useEffect(() => {
    if (contract && !initialised) {
      setZones(contract.zones || []);
      setInitialised(true);
    }
  }, [contract, initialised]);

  if (loading || !contract) {
    return <Spin style={{ display: 'block', margin: '80px auto' }} />;
  }

  if (contract.type !== 'zoned') {
    return (
      <div className={className}>
        <Alert type="warning" message={t('documents.zones.html-not-supported')} showIcon />
        <Button onClick={() => history.push(`/app/documents/contracts/${contractId}`)} style={{ marginTop: 16 }}>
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
          {t('documents.zones.editor-title')} — {contract.fullName || contract.fileName || contractId}
        </h2>
        <Button type="primary" loading={saving} onClick={() => saveZones(zones)}>
          {t('documents.zones.save')}
        </Button>
        <Button onClick={() => history.push(`/app/documents/contracts/${contractId}`)}>{t('GLOBAL.BACK')}</Button>
      </header>
      <ZonedTemplateEditor images={sourceImages} zones={zones} variables={contractVariables} onZonesChange={setZones} />
    </div>
  );
};

export default styled(ContractZones)`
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
