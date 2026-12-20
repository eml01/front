export interface IDayoff {
  id?: string;
  name?: string;
  /** Le code court, celui que la fiche de prestations et le secretariat social lisent.
   *  L'API le nomme `shortCode`; `shortcode` reste accepte a la lecture. */
  shortCode?: string;
  shortcode?: string;
  dayoffType?: string;
  displayUser?: boolean;
  not_counted?: boolean;
  isBucket?: boolean;
  bucketDefaultValue?: number | null;
  unit?: 'd' | 'h' | null;
}
