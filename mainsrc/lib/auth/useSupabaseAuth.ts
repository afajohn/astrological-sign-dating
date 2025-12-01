import { useContext } from 'react';
import { AuthContext } from './AuthSessionProvider';

export const useSupabaseAuth = () => {
  return useContext(AuthContext);
};


