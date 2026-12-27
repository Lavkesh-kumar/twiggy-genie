import { useState, useEffect, useCallback } from 'react';
import { apiFetch, getToken, clearToken } from '../lib/api';

export function useAuth() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchMe = useCallback(async () => {
    const token = getToken();
    if (!token) { setUser(null); setLoading(false); return; }
    try {
      setUser(await apiFetch('/api/auth/me', {}, token));
    } catch {
      clearToken();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchMe(); }, [fetchMe]);

  const refresh = useCallback(() => { setLoading(true); fetchMe(); }, [fetchMe]);
  const signOut = useCallback(() => { clearToken(); setUser(null); }, []);
  const updateUser = useCallback(profile => setUser(profile), []);

  return { user, loading, refresh, signOut, updateUser };
}
