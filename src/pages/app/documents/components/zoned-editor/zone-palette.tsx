import { V4DocumentZoneType } from '@/pages/app/documents/types/zones.types';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

export type ZonePreset = {
  key: string;
  type: V4DocumentZoneType;
  dataKey: string | null;
};

type Props = {
  className?: string;
  onAdd: (preset: ZonePreset) => void;
};

export const ZONE_PRESET_DATA_TRANSFER = 'application/x-shyfter-zone-preset';

export const PALETTE_PRESETS: ZonePreset[] = [
  { key: 'signature', type: 'signature', dataKey: null },
  { key: 'full-name', type: 'name', dataKey: 'user_full_name' },
  { key: 'date', type: 'date', dataKey: 'document_date' },
  { key: 'email', type: 'email', dataKey: 'user_email' },
  { key: 'function', type: 'function', dataKey: 'user_category' },
  { key: 'birthdate', type: 'text', dataKey: 'user_birthdate' },
  { key: 'address-number', type: 'text', dataKey: 'user_address_number' },
  { key: 'zip-city', type: 'text', dataKey: 'user_zip_city' },
  { key: 'country', type: 'text', dataKey: 'user_country' },
  { key: 'custom', type: 'text', dataKey: null },
  { key: 'free_text', type: 'free_text', dataKey: null },
];

export const presetLabel = (preset: ZonePreset, t: (key: string) => string): string =>
  t(`documents.zones.presets.${preset.key}`);

const ZonePalette: React.FC<Props> = ({ className, onAdd }) => {
  const { t } = useTranslation();

  return (
    <div className={className}>
      <h4>{t('documents.zones.palette-title')}</h4>
      <p className="hint">{t('documents.zones.palette-hint')}</p>
      {PALETTE_PRESETS.map((preset) => (
        <div
          key={preset.key}
          className="palette-item"
          draggable
          onDragStart={(event) => {
            event.dataTransfer.setData(ZONE_PRESET_DATA_TRANSFER, JSON.stringify(preset));
            event.dataTransfer.effectAllowed = 'copy';
          }}
          onClick={() => onAdd(preset)}
        >
          {presetLabel(preset, t)}
        </div>
      ))}
    </div>
  );
};

export default styled(ZonePalette)`
  width: 190px;
  flex-shrink: 0;
  padding: 12px;
  border-right: 1px solid #e8e8e8;
  overflow-y: auto;

  h4 {
    margin-bottom: 4px;
  }

  .hint {
    font-size: 11px;
    color: #8c8c8c;
    margin-bottom: 12px;
  }

  .palette-item {
    border: 1px solid #d9d9d9;
    border-radius: 4px;
    padding: 6px 10px;
    margin-bottom: 6px;
    background: #fff;
    cursor: grab;
    font-size: 13px;

    &:hover {
      border-color: #00a651;
      color: #00a651;
    }
  }
`;
