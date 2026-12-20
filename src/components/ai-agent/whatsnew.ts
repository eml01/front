import apiV3 from '@/api/v3';

/**
 * État "déjà vu" des nouveautés, partagé entre le badge du header et le panneau.
 *
 * La date de dernière consultation vit dans le localStorage : le badge est donc par
 * navigateur, pas par utilisateur. Suffisant pour un rappel visuel, et ça évite une
 * colonne et une écriture serveur à chaque ouverture du panneau.
 */

const STORAGE_KEY = 'whatsnew-last-seen';

/**
 * Profondeur retenue au premier passage. Annoncer tout l'historique serait absurde,
 * poser le repère sur le dernier article rendait le badge invisible jusqu'à la
 * publication suivante : on part donc des quinze derniers jours.
 */
const FIRST_VISIT_WINDOW_DAYS = 15;

/** Le panneau signale au header que les nouveautés viennent d'être consultées. */
export const WHATS_NEW_SEEN_EVENT = 'whatsnew:seen';

/** Langues servies par le back ; tout le reste retombe sur le français. */
const SUPPORTED_LANGS = ['fr', 'nl', 'en', 'es'];

export const whatsNewLang = (language: string): string =>
  SUPPORTED_LANGS.includes(language) ? language : 'fr';

export const getLastSeen = (): string | null => {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    // Mode privé ou quota : on se comporte comme une première visite.
    return null;
  }
};

const setLastSeen = (date: string): void => {
  try {
    localStorage.setItem(STORAGE_KEY, date);
  } catch {
    /* noop */
  }
};

type UnseenCount = {
  lang: string;
  count: number;
  latestPublishedAt: string | null;
};

/** Date locale à J-`days`, au format Y-m-d attendu par l'API. */
const daysAgo = (days: number): string => {
  const date = new Date();
  date.setDate(date.getDate() - days);

  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');

  return `${date.getFullYear()}-${month}-${day}`;
};

export const fetchUnseenCount = async (language: string): Promise<UnseenCount> => {
  let since = getLastSeen();

  // Première visite : on fixe le repère à J-15 et on le mémorise, pour que le badge
  // reste stable d'un chargement à l'autre au lieu de glisser chaque jour.
  if (!since) {
    since = daysAgo(FIRST_VISIT_WINDOW_DAYS);
    setLastSeen(since);
  }

  const params = new URLSearchParams({ locale: whatsNewLang(language), since });
  const { response } = await apiV3<UnseenCount>(`v3/whatsnew/unseen-count?${params.toString()}`);

  return response;
};

/** Avis possible sur un article. `null` = pas encore voté, ou vote retiré. */
export type WhatsNewRating = 'up' | 'down';

/**
 * Pose, change ou retire l'avis de l'utilisateur sur un article.
 *
 * `null` envoie `rating=none` plutôt qu'un second clic interprété comme un retrait :
 * l'appel reste idempotent, donc rejouable sans risque de supprimer un vote.
 */
export const sendWhatsNewReaction = async (
  articleId: number,
  rating: WhatsNewRating | null,
): Promise<WhatsNewRating | null> => {
  const { response } = await apiV3<{ rating: WhatsNewRating | null }>(`v3/whatsnew/articles/${articleId}/reaction`, {
    method: 'POST',
    body: JSON.stringify({ rating: rating ?? 'none' }),
  });

  return response?.rating ?? null;
};

/**
 * Marque les nouveautés comme lues jusqu'à `latestPublishedAt` et prévient le header.
 */
export const markWhatsNewSeen = (latestPublishedAt: string | null): void => {
  if (!latestPublishedAt) {
    return;
  }

  if (getLastSeen() === latestPublishedAt) {
    return;
  }

  setLastSeen(latestPublishedAt);

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(WHATS_NEW_SEEN_EVENT));
  }
};
