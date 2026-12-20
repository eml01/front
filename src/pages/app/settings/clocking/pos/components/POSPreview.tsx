import { POSColorType } from '@/types/pos-colors.model';
import React from 'react';

interface Props {
  posColors: POSColorType[];
  mode?: string;
  establishmentName?: string;
  logo?: string | null;
}

interface ThemeDef {
  bgTop: string;
  bgBottom: string;
  textPrimary: string;
  textMuted: string;
  glows: boolean;
}

// Reprend le thème du POS v4 (src/theme/palette.ts) : teal | light | dark.
const THEMES: Record<string, ThemeDef> = {
  teal: {
    bgTop: '#00747F',
    bgBottom: '#003E45',
    textPrimary: '#FFFFFF',
    textMuted: 'rgba(255,255,255,0.66)',
    glows: true,
  },
  light: {
    bgTop: '#ECFFF6',
    bgBottom: '#FFFFFF',
    textPrimary: '#1F2C3D',
    textMuted: '#51657A',
    glows: false,
  },
  dark: {
    bgTop: '#26323F',
    bgBottom: '#161D27',
    textPrimary: '#FFFFFF',
    textMuted: 'rgba(255,255,255,0.62)',
    glows: true,
  },
};

const POSPreview: React.FC<Props> = ({ posColors, mode = 'teal', establishmentName, logo }) => {
  const accent = posColors[0]?.selected || posColors[0]?.colors[0] || '#22EF84';
  const theme = THEMES[mode] || THEMES.teal;
  const name = establishmentName || 'Mon établissement';

  return (
    <div
      style={{
        width: 1440,
        height: 960,
        borderRadius: 44,
        overflow: 'hidden',
        position: 'relative',
        background: `linear-gradient(135deg, ${theme.bgTop} 0%, ${theme.bgBottom} 100%)`,
        boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.04)',
        fontFamily: "'Inter', system-ui, sans-serif",
      }}
    >
      <style>{'@keyframes posPreviewSpin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}'}</style>

      {/* couche de halos d'accent en rotation 360° (comme le fond du POS v4) */}
      {theme.glows && (
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            width: 2200,
            height: 2200,
            marginTop: -1100,
            marginLeft: -1100,
            animation: 'posPreviewSpin 14s linear infinite',
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: '22%',
              left: '20%',
              width: 820,
              height: 820,
              borderRadius: '50%',
              background: accent,
              opacity: 0.2,
              filter: 'blur(150px)',
            }}
          />
          <div
            style={{
              position: 'absolute',
              bottom: '20%',
              right: '18%',
              width: 760,
              height: 760,
              borderRadius: '50%',
              background: accent,
              opacity: 0.14,
              filter: 'blur(150px)',
            }}
          />
        </div>
      )}

      {/* voile lumineux subtil en haut pour la profondeur */}
      {theme.glows && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'radial-gradient(120% 85% at 50% 10%, rgba(255,255,255,0.06), transparent 55%)',
          }}
        />
      )}

      {/* contenu du standby */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 30,
          padding: '0 80px',
        }}
      >
        <div
          style={{
            color: theme.textPrimary,
            fontSize: 66,
            fontWeight: 600,
            letterSpacing: -1,
            textAlign: 'center',
            maxWidth: '100%',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {name}
        </div>
        <div
          style={{
            color: accent,
            fontSize: 250,
            fontWeight: 700,
            lineHeight: 1,
            letterSpacing: -6,
            textShadow: theme.glows ? `0 0 90px ${accent}55` : 'none',
          }}
        >
          08:30
        </div>
        <div style={{ color: theme.textMuted, fontSize: 40, fontWeight: 500 }}>Touchez l'écran pour commencer</div>
      </div>

      {/* logo de la société en pied si présent, sinon branding Shyfter */}
      <div
        style={{
          position: 'absolute',
          bottom: 64,
          left: 0,
          right: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 14,
          opacity: 0.95,
        }}
      >
        {logo ? (
          <img src={logo} alt="company logo" style={{ maxHeight: 88, maxWidth: 520, objectFit: 'contain' }} />
        ) : (
          <>
            <img
              src={process.env.PUBLIC_URL + '/shyfter-logo-min.svg'}
              alt="Shyfter"
              style={{ height: 52, width: 52 }}
            />
            <div style={{ color: theme.textPrimary, fontSize: 48, fontWeight: 700, letterSpacing: -1 }}>shyfter</div>
          </>
        )}
      </div>
    </div>
  );
};

export default POSPreview;
