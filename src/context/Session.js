import React, { createContext, useContext, useEffect, useState } from 'react';
import { backend, configured, loadWorkspace } from '../lib/backend';
import { messageErreur } from '../lib/errors';

const SessionContext = createContext(null);

export function SessionProvider({ children }) {
  const [session, setSession] = useState(null);
  const [member, setMember] = useState(null);
  const [firm, setFirm] = useState(null);
  const [loading, setLoading] = useState(configured);
  const [error, setError] = useState('');
  const userId = session?.user?.id || null;

  useEffect(() => {
    if (!backend) return;
    let active = true;

    backend.auth
      .getSession()
      .then(({ data, error: authError }) => {
        if (!active) return;
        if (authError) setError(messageErreur(authError));
        if (data?.session) {
          setSession(data.session);
        } else {
          setLoading(false);
        }
      })
      .catch((cause) => {
        if (active) {
          setError(messageErreur(cause));
          setLoading(false);
        }
      });

    const { data: listener } = backend.auth.onAuthStateChange((event, next) => {
      if (!active) return;
      if (next) {
        if (event === 'SIGNED_IN') setLoading(true);
        setSession(next);
      } else {
        setSession(null);
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!backend || !userId) {
      Promise.resolve().then(() => {
        setMember(null);
        setFirm(null);
        setLoading(false);
      });
      return;
    }

    let active = true;
    Promise.resolve().then(() => {
      if (active) setLoading(true);
    });

    const userMetadata = session?.user?.user_metadata || {};
    loadWorkspace(userId, {
      firmName: userMetadata.firm_name,
      fullName: userMetadata.full_name,
    })
      .then((workspace) => {
        if (active) {
          setMember(workspace.member);
          setFirm(workspace.firm);
          setError('');
        }
      })
      .catch((cause) => {
        if (active) {
          setMember(null);
          setFirm(null);
          setError(messageErreur(cause));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [userId, session]);

  async function signOut() {
    if (backend) await backend.auth.signOut();
    setSession(null);
    setMember(null);
    setFirm(null);
    setError('');
  }

  return (
    <SessionContext.Provider
      value={{ session, member, firm, loading, error, setError, signOut }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export const useSession = () => useContext(SessionContext);
