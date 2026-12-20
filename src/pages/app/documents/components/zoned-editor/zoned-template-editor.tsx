import { V4DocumentVariables } from '@/pages/app/documents/types/index.types';
import { findVariableLabel, makeZone, V4DocumentZone, zoneSizeFor } from '@/pages/app/documents/types/zones.types';
import { Button } from 'antd';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import ZoneBox from './zone-box';
import ZonePalette, { ZONE_PRESET_DATA_TRANSFER, ZonePreset } from './zone-palette';
import ZoneProperties from './zone-properties';

type Props = {
  className?: string;
  images: string[];
  zones: V4DocumentZone[];
  variables: V4DocumentVariables | null;
  onZonesChange: (zones: V4DocumentZone[]) => void;
};

const BASE_PAGE_WIDTH = 760;

const ZonedTemplateEditor: React.FC<Props> = ({ className, images, zones, variables, onZonesChange }) => {
  const { t } = useTranslation();
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [activePage, setActivePage] = useState(0);
  const [zoom, setZoom] = useState(1);

  const addZone = (preset: ZonePreset, page: number, x: number, y: number) => {
    const zone = makeZone(preset.type, page, x, y, preset.dataKey);
    onZonesChange([...zones, zone]);
    setSelectedIndex(zones.length);
    setActivePage(page);
  };

  const updateZone = (index: number, changes: Partial<V4DocumentZone>) => {
    onZonesChange(zones.map((zone, i) => (i === index ? { ...zone, ...changes } : zone)));
  };

  const deleteZone = (index: number) => {
    onZonesChange(zones.filter((_, i) => i !== index));
    setSelectedIndex(null);
  };

  const onPageDrop = (event: React.DragEvent, page: number) => {
    const raw = event.dataTransfer.getData(ZONE_PRESET_DATA_TRANSFER);
    if (!raw) {
      return;
    }
    let preset: ZonePreset;
    try {
      preset = JSON.parse(raw);
    } catch {
      return;
    }
    event.preventDefault();
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const size = zoneSizeFor(preset.type);
    addZone(
      preset,
      page,
      (event.clientX - rect.left) / rect.width - size.width / 2,
      (event.clientY - rect.top) / rect.height - size.height / 2,
    );
  };

  const selectedZone = selectedIndex !== null ? zones[selectedIndex] || null : null;

  return (
    <div className={className}>
      <ZonePalette onAdd={(preset) => addZone(preset, activePage, 0.1, 0.1)} />

      <div className="pages-wrapper">
        <div className="toolbar">
          <Button size="small" onClick={() => setZoom(Math.max(0.5, Math.round((zoom - 0.25) * 100) / 100))}>
            -
          </Button>
          <span className="zoom-value">{Math.round(zoom * 100)}%</span>
          <Button size="small" onClick={() => setZoom(Math.min(2, Math.round((zoom + 0.25) * 100) / 100))}>
            +
          </Button>
        </div>
        <div className="pages">
          {images.map((src, page) => (
            <div key={src} className="page-container" style={{ width: BASE_PAGE_WIDTH * zoom }}>
              <div
                className={`page ${activePage === page ? 'active' : ''}`}
                onMouseDown={() => {
                  setActivePage(page);
                  setSelectedIndex(null);
                }}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => onPageDrop(event, page)}
              >
                <img src={src} alt={t('documents.zones.page-alt', { number: page + 1 })} draggable={false} />
                {zones.map((zone, index) =>
                  zone.page === page ? (
                    <ZoneBox
                      key={index}
                      zone={zone}
                      label={findVariableLabel(variables, zone.dataKey) || t(`documents.zones.types.${zone.type}`)}
                      selected={selectedIndex === index}
                      onSelect={() => {
                        setSelectedIndex(index);
                        setActivePage(page);
                      }}
                      onChange={(changes) => updateZone(index, changes)}
                    />
                  ) : null,
                )}
              </div>
              <div className="page-number">{t('documents.zones.page-number', { number: page + 1 })}</div>
            </div>
          ))}
        </div>
      </div>

      <ZoneProperties
        zone={selectedZone}
        variables={variables}
        onChange={(changes) => selectedIndex !== null && updateZone(selectedIndex, changes)}
        onDelete={() => selectedIndex !== null && deleteZone(selectedIndex)}
      />
    </div>
  );
};

export default styled(ZonedTemplateEditor)`
  display: flex;
  border: 1px solid #e8e8e8;
  border-radius: 4px;
  background: #fff;
  height: calc(100vh - 220px - var(--v4-banner, 0px));
  min-height: 500px;

  .pages-wrapper {
    flex: 1;
    display: flex;
    flex-direction: column;
    background: #f0f2f5;
    min-width: 0;

    .toolbar {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 8px;
      border-bottom: 1px solid #e8e8e8;
      background: #fff;

      .zoom-value {
        min-width: 48px;
        text-align: center;
        font-size: 12px;
      }
    }

    .pages {
      flex: 1;
      overflow: auto;
      padding: 16px;
    }

    .page-container {
      margin: 0 auto 8px;

      .page {
        position: relative;
        box-shadow: 0 1px 4px rgba(0, 0, 0, 0.15);
        background: #fff;

        &.active {
          outline: 2px solid #00a651;
        }

        img {
          display: block;
          width: 100%;
          height: auto;
        }
      }

      .page-number {
        text-align: center;
        font-size: 11px;
        color: #8c8c8c;
        margin: 4px 0 12px;
      }
    }
  }
`;
