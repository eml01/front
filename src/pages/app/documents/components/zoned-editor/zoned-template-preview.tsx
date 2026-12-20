import { findVariableLabel, V4DocumentZone } from '@/pages/app/documents/types/zones.types';
import colors from '@/styles/colors';
import { Button } from 'antd';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

type Props = {
  className?: string;
  images: string[];
  zones: V4DocumentZone[];
  variables?: { [group: string]: { [key: string]: string } } | null;
  actions?: React.ReactNode;
  leftActions?: React.ReactNode;
};

const ZonedTemplatePreview: React.FC<Props> = ({ className, images, zones, variables, actions, leftActions }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const [page, setPage] = useState<number>(0);

  const currentPage = Math.min(page, images.length - 1);

  return (
    <div className={className}>
      {(images.length > 1 || actions || leftActions) && (
        <div className="toolbar">
          <div className="left-group">
            {images.length > 1 && (
              <div className="pager">
                <span className="pager-title">{t('GLOBAL.PAGINATION')}</span>
                <Button disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}>
                  ‹
                </Button>
                <span className="pager-label">
                  {currentPage + 1} / {images.length}
                </span>
                <Button disabled={currentPage === images.length - 1} onClick={() => setPage(currentPage + 1)}>
                  ›
                </Button>
              </div>
            )}
            {leftActions}
          </div>
          <div className="actions">{actions}</div>
        </div>
      )}
      <div className="page">
        <img
          src={images[currentPage]}
          alt={t('documents.zones.page-alt', { number: currentPage + 1 })}
          draggable={false}
        />
        {zones.map((zone, index) =>
          zone.page === currentPage ? (
            <div
              key={index}
              className="zone"
              style={{
                left: `${zone.x * 100}%`,
                top: `${zone.y * 100}%`,
                width: `${zone.width * 100}%`,
                height: `${zone.height * 100}%`,
              }}
            >
              <span className="zone-label">
                {findVariableLabel(variables, zone.dataKey) || t(`documents.zones.types.${zone.type}`)}
              </span>
            </div>
          ) : null,
        )}
      </div>
    </div>
  );
};

export default styled(ZonedTemplatePreview)`
  display: flex;
  flex-direction: column;
  gap: 8px;

  .toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 12px 14px;
    position: sticky;
    top: 0;
    z-index: 1;
    background: rgba(255, 255, 255, 0.92);
    border-radius: 4px;
  }

  .toolbar .actions,
  .toolbar .left-group {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  /* stop the page-level fixed ".actions" bar rule from leaking into the toolbar slot */
  .toolbar .actions {
    position: static;
    width: auto;
    min-width: 0;
    bottom: auto;
    margin: 0;
    padding: 0;
    background: none;
    box-shadow: none;
    border-radius: 0;
    z-index: auto;
  }

  .pager {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .pager .ant-btn {
    width: 35px;
    height: 35px;
    padding: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 14px;
    font-weight: 100;
    border-radius: 3px;
    background: ${colors.blue};
    border-color: ${colors.blue};
    color: #fff;

    &:hover,
    &:focus {
      background: #3d4859;
      border-color: #3d4859;
      color: #fff;
    }

    &[disabled],
    &[disabled]:hover {
      background: #e9edf2;
      border-color: #e9edf2;
      color: #b0b7c3;
    }
  }

  .pager-title {
    font-weight: 600;
    color: #29313f;
    margin-right: 4px;
  }

  .pager-label {
    font-size: 14px;
    color: #595959;
    min-width: 44px;
    text-align: center;
  }

  .page {
    position: relative;
    border: 1px solid #e8e8e8;
    border-radius: 4px;
    background: #fff;
    overflow: hidden;

    img {
      display: block;
      width: 100%;
      user-select: none;
    }
  }

  .zone {
    position: absolute;
    border: 1px solid #00a651;
    background: rgba(0, 166, 81, 0.12);
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    box-sizing: border-box;
    pointer-events: none;
  }

  .zone-label {
    font-size: 11px;
    color: #29313f;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    padding: 0 4px;
  }
`;
