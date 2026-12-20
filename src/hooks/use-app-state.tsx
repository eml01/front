import AppContext from '@/pages/app/context';
import { useContext } from 'react';

export const useAppState = () => {
  const { state, dispatch } = useContext(AppContext);

  return { ...state, dispatch };
};
