import { CloseOutlined } from '@ant-design/icons';
import colors from '@/styles/colors';
import { KeyboardEvent, MouseEvent, useEffect, useState } from 'react';
import styled from 'styled-components';
import { isWaiting, LATER_MS, openV4, useV4Audience, write } from './v4-audience';
import { setV4BannerHeight, V4_BANNER_HEIGHT } from './v4-banner-height';

/**
 * « Nouveau · La nouvelle app Shyfter est là »: the band above the V3's header
 * for the V4's audience only (no `?v4preview=1` here: it shows to nobody
 * else), the whole band opening the V4 in a new tab. The cross puts it aside
 * for a week. While it shows, the whole V3 sits lower by its
 * height (`--v4-banner`).
 */
const V4Banner = ({ className }: { className?: string }) => {
  const { invited, key } = useV4Audience('v4-banner');
  const [shown, setShown] = useState(false);

  useEffect(() => {
    setShown(invited && !isWaiting(key));
  }, [invited, key]);

  useEffect(() => {
    setV4BannerHeight(shown ? V4_BANNER_HEIGHT : 0);
    return () => setV4BannerHeight(0);
  }, [shown]);

  if (!shown) return null;

  const close = (event: MouseEvent) => {
    event.stopPropagation();
    write(key, { laterUntil: Date.now() + LATER_MS });
    setShown(false);
  };

  return (
    <div
      className={className}
      role="link"
      tabIndex={0}
      aria-label="Découvrir la nouvelle app Shyfter"
      onClick={openV4}
      onKeyDown={(event: KeyboardEvent) => event.key === 'Enter' && event.target === event.currentTarget && openV4()}
    >
      <span className="tag">Nouveau</span>
      <span className="text">La nouvelle app Shyfter est là</span>
      <span className="cta">Découvrir la nouvelle app →</span>
      <button type="button" className="close" onClick={close} aria-label="Fermer">
        <CloseOutlined />
      </button>
    </div>
  );
};

export default styled(V4Banner)`
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: ${V4_BANNER_HEIGHT}px;
  z-index: 999;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 0 40px;
  background: ${colors.blue};
  color: white;
  font-size: 12px;
  cursor: pointer;

  &:hover .cta {
    filter: brightness(1.08);
  }

  .tag {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 0 8px;
    line-height: 16px;
    border: 1px solid ${colors.green};
    border-radius: 999px;
    color: ${colors.green};
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.5px;
    text-transform: uppercase;

    &::before {
      content: '';
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: ${colors.green};
    }
  }

  .text {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .cta {
    padding: 2px 12px;
    line-height: 16px;
    border: 0;
    border-radius: 999px;
    background: ${colors.green};
    color: white;
    font-size: 11px;
    font-weight: 600;
    white-space: nowrap;
  }

  .close {
    position: absolute;
    right: 16px;
    border: 0;
    background: none;
    color: rgba(255, 255, 255, 0.7);
    cursor: pointer;

    &:hover {
      color: white;
    }
  }

  @media screen and (max-width: 600px) {
    .text {
      display: none;
    }
  }
`;
