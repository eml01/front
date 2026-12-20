import Icon from '@/components/icon/Icon';
import colors from '@/styles/colors';
import { Button, Radio, Space, Spin, Tooltip, Typography, message } from 'antd';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

type QrFormat = 'svg' | 'png';

type Props = {
  fetchQr?: (format: QrFormat) => Promise<Blob>;
  onDownload?: (format: QrFormat) => void;
  onPrint?: () => void;
  className?: string;
};

const QrPreview: React.FC<Props> = ({ fetchQr, onDownload, onPrint, className }) => {
  const { t } = useTranslation('recruitment');
  const [format, setFormat] = useState<QrFormat>('svg');
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!fetchQr) return;
    let active = true;
    let created: string | null = null;
    const load = async () => {
      setLoading(true);
      setError(false);
      try {
        const blob = await fetchQr(format);
        if (!active) return;
        created = URL.createObjectURL(blob);
        setBlobUrl(created);
      } catch {
        if (!active) return;
        setBlobUrl(null);
        setError(true);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
      if (created) URL.revokeObjectURL(created);
    };
  }, [fetchQr, format]);

  const handleDownload = () => {
    if (blobUrl) {
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = `qr-code.${format}`;
      a.click();
      return;
    }
    onDownload?.(format);
  };

  const handlePrint = () => {
    if (blobUrl) {
      const w = window.open('');
      if (!w) {
        message.error(t('COMMON.LOAD_ERROR'));
        return;
      }
      w.document.write(`<img src="${blobUrl}" style="max-width:100%" onload="window.print()" />`);
      w.document.close();
      return;
    }
    onPrint?.();
  };

  const downloadDisabled = loading || (!blobUrl && !onDownload);
  const printDisabled = loading || (!blobUrl && !onPrint);

  return (
    <div className={className}>
      <div className="frame">
        {loading ? (
          <Spin />
        ) : blobUrl ? (
          <img className="qr-image" src={blobUrl} alt={t('SOURCES.QR_CODE')} />
        ) : error ? (
          <Typography.Text className="error-text" type="danger">
            {t('COMMON.LOAD_ERROR')}
          </Typography.Text>
        ) : (
          <Icon icon={['fas', 'qrcode']} className="placeholder-icon" />
        )}
      </div>
      <Space size={6}>
        <Radio.Group value={format} onChange={(e) => setFormat(e.target.value)} size="small">
          <Radio.Button value="svg">SVG</Radio.Button>
          <Radio.Button value="png">PNG</Radio.Button>
        </Radio.Group>
        <Tooltip title={t('COMMON.DOWNLOAD')}>
          <Button icon={<Icon icon={['fas', 'download']} />} onClick={handleDownload} disabled={downloadDisabled} />
        </Tooltip>
        <Tooltip title={t('COMMON.PRINT')}>
          <Button icon={<Icon icon={['fas', 'print']} />} onClick={handlePrint} disabled={printDisabled} />
        </Tooltip>
      </Space>
    </div>
  );
};

const QrPreviewStyled = styled(QrPreview)`
  text-align: center;

  .frame {
    width: 150px;
    height: 150px;
    margin: 0 auto 12px;
    border: 1px solid ${colors.greyLight};
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #fff;
  }

  .qr-image {
    width: 140px;
    height: 140px;
  }

  .error-text {
    font-size: 12px;
    padding: 0 8px;
  }

  .placeholder-icon {
    font-size: 96px;
    color: ${colors.blue};
  }
`;

export default QrPreviewStyled;
