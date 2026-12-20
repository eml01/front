import AuthContext from '@/context';
import { useContext } from 'react';

export const useAuthState = () => {
  const { state, dispatch } = useContext(AuthContext);

  return { ...state, dispatch };
};
