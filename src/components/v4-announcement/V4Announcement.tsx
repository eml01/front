import { Button, Modal } from 'antd';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import colors from '@/styles/colors';
import { isV4Preview, isWaiting, LATER_MS, openV4, useV4Audience, write } from './v4-audience';

const SHOW_DELAY_MS = 1500;
/** The film never shrinks below this height, nor the window closer to the screen's edges than this. */
const MIN_FILM_HEIGHT = 160;
const SCREEN_MARGIN = 48;

/** The promo film « shyfter-app-promo » on Cloudflare Stream, playing by itself, so muted. */
const PROMO_VIDEO_URL =
  'https://customer-35h9exx3efle3li3.cloudflarestream.com/7d0c401559b92447ea9303c38486e8f5/iframe?letterboxColor=black&autoplay=true&muted=true';

/** What the V4 changes, in three cards under the film. */
const HIGHLIGHTS = [
  { title: 'Planning plus rapide', text: 'Vos horaires en quelques clics.' },
  { title: 'Rapports repensés', text: 'Les chiffres utiles, sans détour.' },
  { title: 'Shyftie sur chaque page', text: 'Votre assistant IA, toujours là.' },
];

/**
 * « La V4 est arrivée »: the window every account's admins, planners
 * and HR see once on the V3, with the promo film, saying the V4 runs beside
 * the V3 until the V3 ends on 1 June 2027, and opening the V4 in a new tab.
 * Never while impersonating. `?v4preview=1` shows it anyway, to try it.
 */
const V4Announcement = () => {
  const { invited, key } = useV4Audience('v4-announcement');
  const [open, setOpen] = useState(false);
  const [filmWidth, setFilmWidth] = useState<number>();
  const contentRef = useRef<HTMLDivElement>(null);
  const filmRef = useRef<HTMLDivElement>(null);

  // the whole window fits the screen, never scrolling: the film takes the height the rest leaves
  useLayoutEffect(() => {
    if (!open) return;
    const fit = () => {
      const content = contentRef.current;
      const film = filmRef.current;
      const modal = content?.closest('.ant-modal-content');
      if (!content || !film || !(modal instanceof HTMLElement)) return;
      const rest = modal.offsetHeight - film.offsetHeight;
      const height = Math.max(MIN_FILM_HEIGHT, window.innerHeight - SCREEN_MARGIN - rest);
      setFilmWidth(Math.min(content.clientWidth, (height * 16) / 9));
    };
    // the dialog's portal may mount a frame after the window opens
    const frame = requestAnimationFrame(fit);
    fit();
    window.addEventListener('resize', fit);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', fit);
    };
  }, [open]);

  useEffect(() => {
    if (!isV4Preview() && (!invited || isWaiting(key))) return;
    const timer = setTimeout(() => setOpen(true), SHOW_DELAY_MS);
    return () => clearTimeout(timer);
  }, [invited, key]);

  const later = () => {
    write(key, { laterUntil: Date.now() + LATER_MS });
    setOpen(false);
  };
  const discover = () => {
    write(key, { dismissed: true });
    setOpen(false);
    openV4();
  };

  return (
    <Modal
      visible={open}
      onCancel={later}
      centered
      width={860}
      bodyStyle={{ padding: '32px 36px 8px' }}
      footer={
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, padding: '8px 20px 12px' }}>
          <Button size="large" onClick={later} style={{ height: 44, padding: '0 22px', fontSize: 15 }}>
            Plus tard
          </Button>
          <Button
            size="large"
            type="primary"
            onClick={discover}
            style={{ height: 44, padding: '0 28px', fontSize: 15, borderRadius: 22 }}
          >
            Découvrir la V4 →
          </Button>
        </div>
      }
    >
      <div ref={contentRef}>
        <span
          style={{
            display: 'inline-block',
            marginBottom: 12,
            padding: '4px 12px',
            borderRadius: 999,
            background: colors.greenExtraLight,
            border: `1px solid ${colors.greenLight}`,
            color: colors.green,
            fontSize: 12,
            fontWeight: 600,
            letterSpacing: 0.4,
            textTransform: 'uppercase',
          }}
        >
          Accès anticipé
        </span>
        <h2 style={{ margin: '0 0 6px', fontSize: 28, lineHeight: 1.25, fontWeight: 700 }}>
          Shyfter fait peau neuve, et vous êtes parmi les premiers
        </h2>
        <p style={{ margin: '0 0 20px', fontSize: 16, color: '#5D6676' }}>
          Votre compte a été choisi pour découvrir la V4 avant tout le monde.
        </p>
        {open && (
          <div
            ref={filmRef}
            style={{
              position: 'relative',
              width: filmWidth ?? '100%',
              aspectRatio: '16 / 9',
              margin: '0 auto 20px',
              borderRadius: 16,
              overflow: 'hidden',
              boxShadow: '0 12px 32px rgba(0, 0, 0, 0.18)',
            }}
          >
            <iframe
              src={PROMO_VIDEO_URL}
              title="Shyfter V4"
              allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }}
            />
          </div>
        )}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
            gap: 12,
            marginBottom: 20,
          }}
        >
          {HIGHLIGHTS.map(({ title, text }) => (
            <div key={title} style={{ padding: '14px 16px', borderRadius: 12, background: colors.greenExtraLight }}>
              <div style={{ fontSize: 15, fontWeight: 600, color: colors.green }}>{title}</div>
              <div style={{ fontSize: 14, color: '#5D6676' }}>{text}</div>
            </div>
          ))}
        </div>
        <p style={{ fontSize: 15, lineHeight: 1.6 }}>
          <strong>Même compte, mêmes données.</strong> La V3 et la V4 restent accessibles en parallèle : vous passez de
          l&apos;une à l&apos;autre quand vous voulez. La V3 sera arrêtée le 1er juin 2027.
        </p>
      </div>
    </Modal>
  );
};

export default V4Announcement;
