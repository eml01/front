import { useMutation } from '@tanstack/react-query';
import { sendEbloxContracts } from '../api';

export const useSendEbloxContracts = () => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['send-eblox-contracts'],
    mutationFn: () => sendEbloxContracts(),
  });

  return {
    sendEbloxContracts: mutate,
    isLoading,
  };
};
