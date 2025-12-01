import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { Session } from '@supabase/supabase-js';
import { supabase } from '../supabase';
import { withRetry } from '../utils/retry';

type AuthContextValue = {
  session: Session | null;
  isLoading: boolean;
  signOut: () => Promise<void>;
};

export const AuthContext = createContext<AuthContextValue>({
  session: null,
  isLoading: true,
  signOut: async () => {},
});

export const AuthSessionProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;
      if (error) {
        console.error('Failed to get session:', error);
      }
      setSession(data.session ?? null);
      setIsLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession ?? null);
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const signOut = useCallback(async () => {
    try {
      // Sign out from Supabase with retry logic for network issues
      // Add timeout to prevent hanging on slow/unreliable networks
      const signOutPromise = withRetry(
        async () => {
          const { error } = await supabase.auth.signOut();
          if (error) {
            console.error('Sign out error:', error);
            throw error;
          }
        },
        {
          maxRetries: 2,
          delay: 1000,
          onRetry: (error, attempt) => {
            console.log(`Sign out retry attempt ${attempt}:`, error);
          },
        }
      );

      // Add timeout (10 seconds) to prevent indefinite hanging on slow networks
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error('Sign out timed out. Please check your connection.')), 10000);
      });

      await Promise.race([signOutPromise, timeoutPromise]);
      
      // Clear session state after successful signout
      setSession(null);
      // Session state will also update via onAuthStateChange listener
    } catch (error) {
      console.error('Failed to sign out after retries:', error);
      // Don't restore session - let the error be handled by the caller
      // The session might still be valid if signout failed
      throw error; // Re-throw so caller can handle it
    }
  }, []);

  const value = useMemo<AuthContextValue>(() => ({ session, isLoading, signOut }), [session, isLoading, signOut]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};


