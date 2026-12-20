import apiV3 from '@/api/v3';
import { Button, Checkbox, Modal } from 'antd';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import styled from 'styled-components';

/**
 * La vidéo d'un écran de paie, montrée la première fois qu'on y arrive.
 *
 * Une vidéo par écran plutôt qu'un accueil unique : un responsable ne rencontre
 * l'export que le jour où il exporte, et une visite guidée vue un mois plus tôt
 * n'apprend rien ce jour-là. Chaque écran porte donc son propre notice, et fermer
 * celle de la clôture ne dit rien de celle de la balance.
 *
 * Le choix « ne plus montrer » est gardé côté serveur (`v3/notices`), pas en
 * localStorage : il suit la personne d'un navigateur à l'autre. Fermer sans cocher
 * la case ne décide rien, la vidéo revient à la prochaine visite.
 */

/** Ce que joue un écran, et sous quel nom le back garde le « ne plus montrer ». */
export interface Chapter {
  /** Nom du notice, tel que `App\Shyfter\Users\Notices` le connaît. */
  notice: string;
  /** Clé de titre dans v4.json. */
  labelKey: string;
  /**
   * Ids Cloudflare Stream, une par langue réellement enregistrée.
   *
   * Le commentaire est parlé : il n'existe pas de montage neutre, et une voix
   * française sous une interface néerlandaise n'apprend rien à personne. Une langue
   * sans enregistrement n'a donc pas de fenêtre du tout, plutôt que celle d'un
   * autre. Ajouter une langue est ajouter une ligne ici.
   *
   * Si le compte cesse de servir l'hôte partagé, la source devient
   * https://customer-<code>.cloudflarestream.com/<id>/iframe — une ligne.
   */
  videos: Record<string, string>;
}

/**
 * L'introduction n'est l'écran de personne : elle passe à la première arrivée dans
 * la section, quel que soit l'écran, avant que celui-ci ne montre le sien.
 */
const INTRO: Chapter = {
  notice: 'payroll-intro',
  labelKey: 'payroll.video.intro',
  videos: {
    fr: 'abeb0aff3d7110a2808c871422aa48b3',
    nl: 'ba395ae224ad4ccdb3819c36998fd92a',
  },
};

/** Le chapitre de chaque écran, dans l'ordre de la sous-nav. Verrouillage n'en a pas. */
const BY_SCREEN: { path: string; chapter: Chapter }[] = [
  {
    path: '/app/payroll/closing',
    chapter: {
      notice: 'payroll-closing',
      labelKey: 'payroll.video.closing',
      videos: {
        fr: '9c2b745ae0145b80106e30ad9ac584f6',
        nl: '935c0249d74bc725bd18e6bfb343076a',
      },
    },
  },
  {
    path: '/app/payroll/period-summary',
    chapter: {
      notice: 'payroll-period-summary',
      labelKey: 'payroll.video.period-summary',
      videos: {
        fr: 'b39038721e5504406df1dcbd7061aeff',
        nl: '233e6c67e569dadd3c69d81715737cd8',
      },
    },
  },
  {
    path: '/app/payroll/export',
    chapter: {
      notice: 'payroll-export',
      labelKey: 'payroll.video.export',
      videos: {
        fr: '08ae1012b97689e9543b5118ddbc4067',
        nl: 'a4cf676dcd179e2fdf213c7d8d584238',
      },
    },
  },
  {
    path: '/app/payroll/full-report',
    chapter: {
      notice: 'payroll-full-report',
      labelKey: 'payroll.video.full-report',
      videos: {
        fr: '8689704d71a3d1a8069a2d85937608ff',
        nl: 'd975c4eea2d7c637c2fc6c6461de2b47',
      },
    },
  },
  {
    path: '/app/payroll/hours-balance',
    chapter: {
      notice: 'payroll-hours-balance',
      labelKey: 'payroll.video.hours-balance',
      videos: {
        fr: 'ff6556fc3003e41f31be33aca644d0b7',
        nl: 'ee7ac9cb29ce7ec47058c3e85ebffcce',
      },
    },
  },
];

/**
 * Les notices déjà écartées, lues une fois par chargement de page.
 *
 * Le shell se remonte à chaque changement d'onglet : sans ce cache, passer de la
 * clôture aux fiches rappellerait l'endpoint à chaque fois.
 */
let dismissedOnce: Promise<string[]> | null = null;

const fetchDismissed = (): Promise<string[]> => {
  if (dismissedOnce === null) {
    dismissedOnce = apiV3<{ dismissed: string[] }>('v3/notices')
      .then(({ response }) => response?.dismissed || [])
      // Un notice que personne ne peut lire est un notice que personne ne doit voir :
      // se taire vaut mieux que rouvrir la vidéo à chaque visite.
      .catch(() => [] as string[]);
  }

  return dismissedOnce;
};

/** Fermées sans cocher la case : elles reviendront, mais pas avant un rechargement. */
const closedThisLoad = new Set<string>();

/** i18next peut porter une région, "fr-BE" autant que "fr", les enregistrements non. */
const languageOf = (value?: string): string => (value || '').slice(0, 2).toLowerCase();

/**
 * Le chapitre à montrer ici, ou rien.
 *
 * L'intro passe avant celui de l'écran : deux fenêtres l'une sur l'autre se lisent
 * comme une panne, donc l'écran montrera la sienne à la visite suivante. Une langue
 * sans enregistrement n'a pas de fenêtre du tout, plutôt que la voix d'une autre.
 */
export const chapterFor = (
  pathname: string,
  language?: string,
  dismissed: string[] = [],
  closed: ReadonlySet<string> = closedThisLoad,
): Chapter | undefined => {
  const spoken = languageOf(language);

  const pending = (chapter?: Chapter): Chapter | undefined => {
    if (!chapter || !chapter.videos[spoken]) return undefined;
    if (dismissed.includes(chapter.notice) || closed.has(chapter.notice)) return undefined;

    return chapter;
  };

  return pending(INTRO) || pending(BY_SCREEN.find((entry) => pathname.startsWith(entry.path))?.chapter);
};

interface Props {
  className?: string;
}

const PayrollVideo: React.FC<Props> = ({ className }) => {
  const { t, i18n } = useTranslation(undefined, { useSuspense: false });
  const { pathname } = useLocation();
  const [dismissed, setDismissed] = useState<string[] | null>(null);
  /** Le chapitre choisi pour cet écran, gardé tant qu'on y reste. */
  const [active, setActive] = useState<Chapter | null>(null);
  const [visible, setVisible] = useState<boolean>(false);
  const [dontShowAgain, setDontShowAgain] = useState<boolean>(false);
  const [dismissing, setDismissing] = useState<boolean>(false);

  useEffect(() => {
    let mounted = true;
    fetchDismissed().then((list) => {
      if (mounted) setDismissed(list);
    });

    return () => {
      mounted = false;
    };
  }, []);

  /**
   * Le choix se fait une fois par écran, et ne se refait pas parce qu'on vient de
   * fermer une fenêtre : sans quoi refermer l'intro ouvrirait aussitôt celle de
   * l'écran.
   */
  useEffect(() => {
    if (dismissed === null) {
      return;
    }

    const choice = chapterFor(pathname, i18n.language, dismissed);

    setActive(choice || null);
    setVisible(!!choice);
    setDontShowAgain(false);
  }, [pathname, dismissed, i18n.language]);

  // Fermer est aussi ce qui enregistre le choix : la case seule ne décide rien, donc
  // une case cochée puis regrettée coûte un décochage.
  const close = () => {
    if (!active) {
      return;
    }

    closedThisLoad.add(active.notice);
    setVisible(false);

    if (!dontShowAgain) {
      return;
    }

    setDismissing(true);
    apiV3('v3/notices/dismiss', { method: 'POST', body: JSON.stringify({ notice: active.notice }) })
      .catch(() => undefined)
      .finally(() => setDismissing(false));
  };

  const videoId = active && active.videos[languageOf(i18n.language)];

  // Rien n'est monté tant qu'aucun chapitre n'est en attente : pas de dialogue, pas
  // d'iframe, et aucune vidéo pour une langue qui n'a pas d'enregistrement.
  if (!active || !videoId) {
    return null;
  }

  return (
    <Modal
      className={className}
      visible={visible}
      title={null}
      closable={false}
      width={860}
      centered
      destroyOnClose
      maskStyle={{ backgroundColor: 'rgba(0, 0, 0, 0.8)' }}
      onCancel={close}
      footer={
        <div className="video-footer">
          <Checkbox checked={dontShowAgain} disabled={dismissing} onChange={(e) => setDontShowAgain(e.target.checked)}>
            {t('payroll.video.dismiss')}
          </Checkbox>
          <Button type="primary" loading={dismissing} onClick={close}>
            {t('GLOBAL.CLOSE')}
          </Button>
        </div>
      }
    >
      <div className="video-frame">
        <iframe
          src={`https://iframe.videodelivery.net/${videoId}?autoplay=true`}
          title={t(active.labelKey)}
          allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture;"
          allowFullScreen
          frameBorder="0"
        />
      </div>
    </Modal>
  );
};

export default styled(PayrollVideo)`
  .video-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .video-frame {
    position: relative;
    padding-top: 56.25%;
    border-radius: 5px;
    overflow: hidden;

    iframe {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
    }
  }
`;
