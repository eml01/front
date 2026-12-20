import React, { FC } from 'react';
import { Tooltip } from 'antd';

type Agency = {
  id: string;
  slug: string;
  label: string;
  logo: string | null;
  logoUrl?: string | null;
};

type Props = {
  agencies?: Agency[] | null;
  size?: number;
  gap?: number;
  style?: React.CSSProperties;  /**
   * 'icon' (default) draws the square marketplace icon at `size` px.
   * 'logo' draws the agency's wider logo at `size` px high when it has one,
   * and falls back to the icon otherwise — for places with room for a brand.
   */
  variant?: 'icon' | 'logo';
};

/**
 * Renders a row of small marketplace logos for the agencies that "manage"
 * a worker. Falls back to a coloured initial when the marketplace has no
 * logo. Returns null when there is nothing to show so consumers can place
 * it freely without worrying about empty space.
 */
const ManagedAgencyBadges: FC<Props> = ({ agencies, size = 14, gap = 3, style, variant = 'icon' }) => {
  if (!agencies || agencies.length === 0) {
    return null;
  }
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap,
        verticalAlign: 'middle',
        marginLeft: 6,
        ...(style ?? {}),
      }}
    >
      {agencies.map((a) => (
        <Tooltip key={a.id} title={a.label} placement="top">
          {variant === 'logo' && a.logoUrl ? (
            <img
              src={a.logoUrl}
              alt={a.label}
              height={size}
              style={{ height: size, width: 'auto', maxWidth: size * 6, objectFit: 'contain', display: 'inline-block' }}
            />
          ) : a.logo ? (
            <img
              src={a.logo}
              alt={a.label}
              width={size}
              height={size}
              style={{
                width: size,
                height: size,
                objectFit: 'contain',
                borderRadius: 3,
                background: '#fff',
                border: '1px solid #e5e7eb',
                padding: 1,
              }}
            />
          ) : (
            <span
              style={{
                width: size,
                height: size,
                lineHeight: `${size}px`,
                textAlign: 'center',
                fontSize: Math.round(size * 0.6),
                fontWeight: 600,
                color: '#fff',
                background: '#005961',
                borderRadius: 3,
                display: 'inline-block',
              }}
            >
              {a.label?.charAt(0)?.toUpperCase() || 'A'}
            </span>
          )}
        </Tooltip>
      ))}
    </span>
  );
};

export default ManagedAgencyBadges;
