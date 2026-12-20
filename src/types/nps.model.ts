export type NpsCategory = 'detractor' | 'passive' | 'promoter';

export type NpsEventType =
  | 'shown'
  | 'score_selected'
  | 'score_changed'
  | 'comment_submitted'
  | 'dismissed'
  | 'snoozed'
  | 'closed';

export interface NpsTexts {
  question: string;
  scale: { min: string; max: string };
  open_question: { detractor: string; passive: string; promoter: string };
  comment_placeholder: string;
  your_score: string;
  edit: string;
  submit: string;
  later: string;
  thanks: { title: string; message: string };
}

export interface NpsInvitation {
  id: number;
  role: string;
  trigger_type: string;
  seen_count: number;
}

export interface NpsPendingResponse {
  invitation: NpsInvitation | null;
  locale?: string;
  texts?: NpsTexts;
}

export interface NpsResponsePayload {
  score: number;
  comment?: string | null;
  response_time_ms?: number;
  locale?: string;
}
