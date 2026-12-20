const AI_AGENT_OPEN_EVENT = 'ai-agent:open';

/** Onglets du panneau qu'un appelant externe peut demander à l'ouverture. */
export type AiAgentTab = 'assistant' | 'support' | 'help' | 'whatsnew';

const dispatchBrowserEvent = (eventName: string, detail?: unknown): void => {
  if (typeof window === 'undefined') {
    return;
  }
  window.dispatchEvent(detail === undefined ? new Event(eventName) : new CustomEvent(eventName, { detail }));
};

/**
 * @param tab Onglet à afficher à l'ouverture. Sert au badge des nouveautés : cliquer sur
 *            l'aide avec des articles non lus doit mener droit à l'onglet Nouveautés,
 *            sinon le badge resterait allumé après le clic.
 */
export const openAiAgent = (tab?: AiAgentTab): void => {
  dispatchBrowserEvent(AI_AGENT_OPEN_EVENT, tab ? { tab } : undefined);
};

export { AI_AGENT_OPEN_EVENT };

