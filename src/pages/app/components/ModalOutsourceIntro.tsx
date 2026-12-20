import apiV3 from '@/api/v3';
import AppContext from '@/pages/app/context';
import { hasPack, isAdmin } from '@/utils';
import { PackSlug } from '@/types/feature-slugs.generated';
import { Button, Checkbox, Modal } from 'antd';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

/**
 * Intro video, shown once to the admins of an account on the Outsource pack.
 *
 * Shown again at the next visit if they simply close it: the only way out for
 * good is ticking the box before leaving, and that choice is stored server side
 * so it follows the person from one browser to the next.
 */

/** Notice name, as the back office knows it. */
const NOTICE = 'outsource-intro';

/**
 * Cloudflare Stream ids, one per language the video was actually recorded in.
 *
 * The commentary is spoken, so there is no such thing as a language neutral cut:
 * a French voice under a Dutch interface teaches nobody anything. A language we
 * have no recording for therefore gets no modal at all, rather than someone
 * else's. Adding a language is adding a line here.
 *
 * If the account stops serving the shared host, the src becomes
 * https://customer-<code>.cloudflarestream.com/<id>/iframe — one line.
 */
const VIDEO_BY_LANGUAGE: Record<string, string> = {
  fr: 'c450107785e84450ae65b2ba365e6ca6',
  nl: 'b97845d6ea8d805e515a022c363ef158',
};

interface Props {
  className?: string;
}

const ModalOutsourceIntro: React.FC<Props> = ({ className }) => {
  const { t, i18n } = useTranslation();
  const {
    state: { activeDepartment, featuresContext },
  } = useContext(AppContext);

  const [visible, setVisible] = useState<boolean>(false);
  const [dontShowAgain, setDontShowAgain] = useState<boolean>(false);
  const [dismissing, setDismissing] = useState<boolean>(false);

  // i18next can carry a region, "fr-BE" as much as "fr", while the recordings
  // are per language.
  const videoId = VIDEO_BY_LANGUAGE[(i18n.language || '').slice(0, 2).toLowerCase()];

  // The Outsource pack, not the marketplace app: installing the integration is
  // something any account can do, while this video explains the product an
  // Outsource client bought. Same reading of "this is an Outsource account" as
  // the logo and the landing week.
  const concerned = !!videoId && hasPack(featuresContext, PackSlug.OUTSOURCE) && isAdmin(activeDepartment?.role ?? '');

  useEffect(() => {
    if (!concerned) {
      return;
    }

    let mounted = true;
    apiV3<{ dismissed: string[] }>('v3/notices')
      .then(({ response }) => {
        if (mounted && !(response?.dismissed || []).includes(NOTICE)) {
          setVisible(true);
        }
      })
      // A notice nobody can read is a notice nobody should see: staying quiet
      // is better than opening the video on every single visit.
      .catch(() => undefined);

    return () => {
      mounted = false;
    };
  }, [concerned, activeDepartment?.id]);

  // Closing is also what records the choice: the box on its own decides
  // nothing, so a tick followed by a change of mind costs one untick.
  const close = () => {
    if (!dontShowAgain) {
      setVisible(false);
      return;
    }

    setDismissing(true);
    apiV3('v3/notices/dismiss', { method: 'POST', body: JSON.stringify({ notice: NOTICE }) })
      .catch(() => undefined)
      .finally(() => {
        setDismissing(false);
        setVisible(false);
      });
  };

  // Nothing is mounted when there is no video for this language: no dialog, no
  // iframe, and no call to the notices endpoint either, since the effect above
  // is guarded by the same condition.
  if (!concerned) {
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
        <div className="intro-footer">
          <Checkbox checked={dontShowAgain} disabled={dismissing} onChange={(e) => setDontShowAgain(e.target.checked)}>
            {t('OUTSOURCE.INTRO.DISMISS')}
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
          title={t('OUTSOURCE.INTRO.TITLE')}
          allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture;"
          allowFullScreen
          frameBorder="0"
        />
      </div>
    </Modal>
  );
};

export default styled(ModalOutsourceIntro)`
  .intro-footer {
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
