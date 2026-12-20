import { css } from 'styled-components';

/**
 * Tokens du Shyfter Design System (colors_and_type.css), portes localement
 * par la section Paie. Le reste de l'app tourne encore sur src/styles/colors,
 * donc on scope les variables au lieu de les poser sur :root.
 */
export const payrollTokens = css`
  /* Palette de marque */
  --shy-green-flash: #22ef84;
  --shy-green-flash-hover: #1ad876;
  --shy-green-flash-press: #14b663;
  --shy-green-dark: #005961;
  --shy-green-light: #ecfff6;
  --shy-green-light-2: #d6fbe8;

  /* Neutres */
  --shy-grey-900: #1f2c3d;
  --shy-grey-700: #344054;
  --shy-grey-600: #475467;
  --shy-grey-500: #51657a;
  --shy-grey-400: #667085;
  --shy-grey-300: #98a2b3;
  --shy-grey-200: #d0d5dd;
  --shy-grey-150: #eaecf0;
  --shy-grey-100: #f2f4f7;
  --shy-grey-50: #f9fafb;

  /* Semantique */
  --fg-1: var(--shy-grey-900);
  --fg-2: var(--shy-grey-500);
  --fg-3: var(--shy-grey-300);
  --border-1: var(--shy-grey-150);
  --border-2: #cfd6df;
  --accent: var(--shy-green-flash);
  --accent-hover: var(--shy-green-flash-hover);

  /* Statuts */
  --status-orange: #f59e5c;
  --status-pink: #ec6390;
  --status-red: #e0413f;
  --status-purple: #7c5bd6;
  --status-blue: #3f8cd6;
  --status-grey: #8a9aad;

  /* Fonds derives des statuts, utilises pour les lignes et bandeaux */
  --bg-danger: #fff6f5;
  --bg-danger-soft: #fff1f0;
  --border-danger: #fbd5d0;
  --bg-warning: #fff8e8;
  --bg-warning-soft: #fffcf5;
  /* Fiche validee : vert tres clair, plus discret que la teinte de selection. */
  --bg-validated: #f6fffb;

  --shadow-1: 0 1px 2px rgba(31, 44, 61, 0.06), 0 1px 3px rgba(31, 44, 61, 0.04);
  --shadow-2: 0 4px 12px rgba(31, 44, 61, 0.08), 0 1px 3px rgba(31, 44, 61, 0.04);

  /* Typo : on garde la font du site (Poppins, cf. src/index.css), pas l'Inter
     du design system. Les deux variables restent pour que les ecrans gardent
     la distinction titre / texte du design sans changer de famille. */
  --font-sans: 'Poppins', -apple-system, BlinkMacSystemFont, sans-serif;
  --font-display: 'Poppins', -apple-system, BlinkMacSystemFont, sans-serif;

  font-family: var(--font-sans);
  color: var(--fg-1);
`;

/** Chiffres tabulaires : obligatoire sur tout ce qui est heures, codes, montants. */
export const tabular = css`
  font-variant-numeric: tabular-nums;
`;
