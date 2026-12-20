import { AccountingFeature } from '../types';

/** Marketplace slug of the Dimona feature. */
export const DIMONA_SLUG = 'dimona';

/*
 * Where the ONSS procedure of the Dimona app lives, the same links its install
 * email sends (V3 database/marketplace-content/dimona.md): the video and the
 * PDF guide in Dutch for a Dutch reader, in French for every other one; the
 * certificate and the ONSS employer lookup are the same for all.
 */
const VIDEO = {
  fr: 'https://customer-35h9exx3efle3li3.cloudflarestream.com/3c86eb08957637557a1152e42b9bceed/watch',
  nl: 'https://customer-35h9exx3efle3li3.cloudflarestream.com/509f70879b470fcad23e8d2daa130fa6/watch',
};
const GUIDE = {
  fr: 'https://shyfter-cdn.ams3.digitaloceanspaces.com/dimona/guide-certificat-dimona-fr.pdf',
  nl: 'https://shyfter-cdn.ams3.digitaloceanspaces.com/dimona/guide-certificat-dimona-nl.pdf',
};
const CERTIFICATE = 'https://drive.google.com/file/d/1UVnocPkmM1lTiMFoJKUYZmaSz-6ftV-R/view?usp=sharing';
const NOSS_LOOKUP = 'https://employer-identification-consult.socialsecurity.be/';

export const dimonaProcedureLinks = (language: string) => {
  const dutch = language.toLowerCase().startsWith('nl');

  return [
    { key: 'DIMONA_PROCEDURE.VIDEO', href: dutch ? VIDEO.nl : VIDEO.fr },
    { key: 'DIMONA_PROCEDURE.GUIDE', href: dutch ? GUIDE.nl : GUIDE.fr },
    { key: 'DIMONA_PROCEDURE.CERTIFICATE', href: CERTIFICATE },
    { key: 'DIMONA_PROCEDURE.NOSS_LOOKUP', href: NOSS_LOOKUP },
  ];
};

/** Dimona installed but its ONSS connection not saved yet (V3 `setup_pending`). */
export const dimonaSetupPending = (feature: AccountingFeature, installed: boolean): boolean =>
  installed && feature.name === DIMONA_SLUG && feature.setup_pending === true;

/**
 * The open detail with the setup state of the reloaded catalogue: saving the ONSS connection
 * completes the setup, and the detail must say so without a page refresh.
 */
export const withFreshSetupState = (
  open: AccountingFeature | null,
  catalog: AccountingFeature[],
): AccountingFeature | null => {
  const fresh = open ? catalog.find((feature) => feature.id === open.id) : undefined;
  return open && fresh ? { ...open, setup_pending: fresh.setup_pending } : open;
};
