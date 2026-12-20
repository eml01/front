import { useAppState } from '@/hooks/use-app-state';
import axios from 'axios';
import i18next from 'i18next';
import { useState } from 'react';
import { IHrRuleV2Payload } from '../types';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export type ChatResponse =
  | {
      kind: 'message';
      content: string;
      tokens?: { input: number; output: number };
    }
  | {
      kind: 'rule';
      rule: IHrRuleV2Payload;
      explanation: string | null;
      warnings: string[];
      confidence: number;
      tokens?: { input: number; output: number };
    }
  | {
      kind: 'error';
      message: string;
    };

const baseUrl = `${process.env.REACT_APP_API_URL}/v3/hr/rules-v2/ai`;

export const useRuleAi = () => {
  const { activeDepartment } = useAppState();
  const [loading, setLoading] = useState<boolean>(false);

  const chat = async (messages: ChatMessage[]): Promise<ChatResponse> => {
    setLoading(true);
    try {
      const { data } = await axios.post<ChatResponse>(
        `${baseUrl}/chat`,
        { messages, locale: (i18next.language || 'fr').split('-')[0] },
        { params: { departmentId: activeDepartment?.id } },
      );
      return data;
    } catch (err) {
      const e = err as { response?: { data?: { message?: string } } };
      return { kind: 'error', message: e.response?.data?.message || 'AI chat failed' };
    } finally {
      setLoading(false);
    }
  };

  return { chat, loading };
};
