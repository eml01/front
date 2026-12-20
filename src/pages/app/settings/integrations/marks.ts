/*
 * The marks a card draws instead of the backend's logo (design review of 2026-11-10): the backend's
 * logos are small JPEGs, a wordmark lost in its own white margin, that read poorly in a card's
 * square. PRESENTATION ONLY, by slug, the backend's logo staying the fallback for every feature this
 * table does not name. The same table as the v4 app's
 * (features/settings/utils/integrations/integration-marks.ts): keep both in step. The files are in
 * `public/integrations/`.
 *
 * - `api`: the Shyfter API's own mark, a code glyph on the brand's gradient.
 * - `image`: the partner's logo in its colours on a pale tint of its brand, drawn as an app icon;
 *   `cover` for an icon carrying its own ground, `white` for a symbol white on its brand colour;
 *   `label` names it under the logo, per language when it differs (« ONSS » / « RSZ »).
 */

export type LocalizedText = { default: string } & Partial<Record<string, string>>;

export type IntegrationMark =
  | { kind: 'api' }
  | {
      kind: 'image';
      /** A file under `public/integrations/`, or `backend` for the logo the backend serves. */
      src: string;
      /** The tile's ground: a pale tint of the brand, or the brand itself under a white logo. */
      background: string;
      white?: boolean;
      cover?: boolean;
      label?: LocalizedText;
      /** The label's colour (white by default). */
      ink?: string;
    };

type ImageMark = Extract<IntegrationMark, { kind: 'image' }>;

const tinted = (file: string, background: string, extra: Partial<ImageMark> = {}): IntegrationMark => ({
  kind: 'image',
  src: file,
  background,
  ...extra,
});
const cover = (file: string, background: string): IntegrationMark => ({
  kind: 'image',
  src: file,
  background,
  cover: true,
});
const white = (file: string, background: string): IntegrationMark => ({
  kind: 'image',
  src: file,
  background,
  white: true,
});

const SOCIAL_SECURITY = tinted('social-security-symbol.svg', '#E6F2F3', {
  label: { default: 'ONSS', nl: 'RSZ' },
  ink: '#247F8D',
});
const EASYPAY = tinted('easypay-symbol.svg', '#E6F1FA', { label: { default: 'EasyPay' }, ink: '#286FAD' });
const SD_WORX = tinted('sdworx-symbol.svg', '#EEF0F2', { label: { default: 'SD Worx' }, ink: '#3B4752' });
const PARTENA = cover('partena-symbol.png', '#080070');

const MARKS: Record<string, IntegrationMark> = {
  'shyfter-api': { kind: 'api' },
  'shyfter-api-old': { kind: 'api' },
  acerta: tinted('acerta-symbol.png', '#E8ECF8'),
  'arno-hr': tinted('backend', '#F7E9EA'),
  attentia: tinted('attentia-symbol.png', '#FDF0E6'),
  'attentia-sync': tinted('attentia-symbol.png', '#FDF0E6'),
  ceges: tinted('backend', '#EAF3EA'),
  'easy-online': EASYPAY,
  'easypay-group': EASYPAY,
  'easy-pay-sync': EASYPAY,
  'easy-online-horecafocus': cover('horecafocus-icon.png', '#ECE6EA'),
  'eblox-sdworkx': tinted('sdworx-symbol.svg', '#EEF0F2', { label: { default: 'Eblox' }, ink: '#3B4752' }),
  'sd-workx': SD_WORX,
  'sd-worx-sync': SD_WORX,
  'group-s': tinted('groups-symbol.svg', '#E9EEF0'),
  liantis: tinted('liantis-symbol.svg', '#F1EAF6'),
  'liantis-sync': tinted('liantis-symbol.svg', '#F1EAF6'),
  'partena-okay': PARTENA,
  'partena-sam': PARTENA,
  'partena-expertsalary': PARTENA,
  peoplepay: cover('peoplepay-symbol.jpg', '#2B2D33'),
  pointhr: cover('pointhr-symbol.jpg', '#1570B7'),
  'salary-solution-sync': white('salary-solution-symbol.svg', '#022038'),
  'securex-officient': tinted('securex-symbol.png', '#EFEAF4'),
  'securex-hraccent': tinted('securex-symbol.png', '#EFEAF4'),
  silae: cover('silae-symbol.png', '#D93914'),
  sodalis: tinted('sodalis-symbol.png', '#ECEDF3'),
  sodibe: tinted('sodibe-symbol.png', '#E8F2F8', { label: { default: 'Sodibe' }, ink: '#056A9B' }),
  sodiwe: tinted('sodiwe.png', '#F1F3EF'),
  ssci: tinted('ssci.png', '#FDEEE6'),
  ucm: tinted('ucm-symbol.png', '#E8ECFA'),
  'ucm-sync': tinted('ucm-symbol.png', '#E8ECFA'),
  dimona: SOCIAL_SECURITY,
  'daily-dimona': SOCIAL_SECURITY,
  'check-in-out-at-work': SOCIAL_SECURITY,
};

/** The mark a card draws for this slug, when the table has one. */
export const integrationMarkOf = (slug: string): IntegrationMark | null => MARKS[slug] ?? null;

/** A mark's per-language text for the interface language (`nl-BE` reads as `nl`). */
export const forLanguage = (text: LocalizedText, language: string): string =>
  text[(language || '').slice(0, 2)] ?? text.default;

/** An image mark's URL: the app's own file, or the backend's logo. */
export const markSource = (mark: ImageMark, backendLogo: string | null): string | null =>
  mark.src === 'backend' ? backendLogo : `${process.env.PUBLIC_URL || ''}/integrations/${mark.src}`;
