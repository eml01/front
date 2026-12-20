import {
  useAcknowledgeDimonaCertificateRisk,
  useDimonaCertificatePrompt,
  useLogDimonaCertificateEvent,
  useSubmitDimonaCredentials,
} from '@/hooks/use-dimona-certificate';
import { DimonaCertificateStep, DimonaCredentialResult } from '@/types/dimona-certificate.model';
import { useQueryClient } from '@tanstack/react-query';
import React, { useEffect, useRef, useState } from 'react';
import DimonaCertificateModal from './DimonaCertificateModal';
import DimonaCertificateReminder from './DimonaCertificateReminder';

/**
 * The dimona certificate renewal campaign: a modal for the admins of an account
 * that still has to register our new ONSS certificate and hand back its Client
 * ID, and a reminder strip once they have asked for later.
 *
 * Eligibility is decided server-side (GET v3/dimona/certificate/prompt) so this
 * component never has to know what "a venue that really declares" means.
 */
const DimonaCertificateGate: React.FC = () => {
  const { data } = useDimonaCertificatePrompt();
  const logEvent = useLogDimonaCertificateEvent();
  const submitCredentials = useSubmitDimonaCredentials();
  const acknowledgeRisk = useAcknowledgeDimonaCertificateRisk();
  const queryClient = useQueryClient();

  const prompt = data?.prompt ?? null;
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const shownLogged = useRef(false);

  // A postponed prompt comes back as the strip, not as the modal.
  useEffect(() => {
    if (prompt && !prompt.snoozed) {
      setOpen(true);
    }
  }, [prompt]);

  useEffect(() => {
    if (open && prompt && !shownLogged.current) {
      shownLogged.current = true;
      logEvent.mutate({ type: 'shown' });
    }
  }, [open, prompt, logEvent]);

  if (!prompt) {
    return null;
  }

  const onStep = (step: DimonaCertificateStep) => logEvent.mutate({ type: 'step', step });

  // The cross, the mask and Escape close the modal for this page only: nothing is
  // recorded, so a refresh or a new connection brings it straight back. Only
  // "Plus tard" buys a day.
  const onDismiss = () => setOpen(false);

  const onLater = () => {
    setOpen(false);
    // Refetch once the postponement is recorded: the cached payload still says
    // "not postponed", and switching department and back would have reopened the
    // modal on somebody who just asked for later.
    logEvent.mutate(
      { type: 'later' },
      { onSuccess: () => queryClient.invalidateQueries({ queryKey: ['dimona-certificate-prompt'] }) },
    );
  };

  const onClose = () => {
    setOpen(false);
    setDismissed(true);
    queryClient.invalidateQueries({ queryKey: ['dimona-certificate-prompt'] });
  };

  // Past the deadline: the back end records who typed the word and when, and holds
  // the modal until tomorrow. Back to the strip only once that record exists.
  const onAcknowledgeRisk = async (confirmation: string): Promise<boolean> => {
    try {
      await acknowledgeRisk.mutateAsync(confirmation);
    } catch (error) {
      return false;
    }

    setOpen(false);
    queryClient.invalidateQueries({ queryKey: ['dimona-certificate-prompt'] });

    return true;
  };

  const onSubmit = async (credentials: { onssId: number; clientId: string }[]): Promise<DimonaCredentialResult[]> => {
    try {
      const response = await submitCredentials.mutateAsync(credentials);
      return response.results;
    } catch (error) {
      // A request that never reached us is the same story as an ONSS that did not
      // answer: the screen says so rather than calling the Client ID wrong.
      return credentials.map((credential) => ({
        onssId: credential.onssId,
        status: 'unavailable' as const,
        error: null,
        checks: [],
      }));
    }
  };

  if (open) {
    return (
      <DimonaCertificateModal
        prompt={prompt}
        submitting={submitCredentials.isLoading}
        onStep={onStep}
        onLater={onLater}
        onDismiss={onDismiss}
        onClose={onClose}
        onSubmit={onSubmit}
        onAcknowledgeRisk={onAcknowledgeRisk}
      />
    );
  }

  if (dismissed) {
    return null;
  }

  return (
    <DimonaCertificateReminder prompt={prompt} onOpen={() => setOpen(true)} onDismiss={() => setDismissed(true)} />
  );
};

export default DimonaCertificateGate;
