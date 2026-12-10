import { useCallback, useEffect, useState } from 'react';
import { api, clearSession } from '../lib/api.js';

const message = (error) =>
  error.response?.data?.message ?? 'Não foi possível comunicar com o servidor.';

export function useResource(path) {
  const [state, setState] = useState({ data: null, error: '' });
  const load = useCallback(
    async (signal) => {
      try {
        const result = await api.get(path, { signal });
        if (!signal?.aborted) setState({ data: result.data.data, error: '' });
      } catch (error) {
        if (signal?.aborted) return;
        if (error.response?.status === 401) {
          clearSession();
          window.location.assign('/login');
        }
        setState({
          data: null,
          error: message(error),
          errorCode: error.response?.data?.error?.code,
        });
      }
    },
    [path],
  );
  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);
  return { ...state, reload: load };
}

export function useAction(reload) {
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState(null);
  async function submit(path, body, success, method = 'post') {
    setPending(true);
    setFeedback(null);
    try {
      await api({ method, url: path, data: body });
      await reload();
      setFeedback({ text: success });
      return true;
    } catch (error) {
      setFeedback({ text: message(error), failed: true, code: error.response?.data?.error?.code });
      return false;
    } finally {
      setPending(false);
    }
  }
  return { pending, feedback, submit, clearFeedback: () => setFeedback(null) };
}
