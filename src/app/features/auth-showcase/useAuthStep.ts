import { useCallback, useEffect, useState } from 'react';
import { NavigationType, useLocation, useNavigate, useNavigationType } from 'react-router-dom';

export type AuthStep = 'welcome' | 'form';

const isForm = (state: unknown): boolean =>
  typeof state === 'object' && state !== null && 'authForm' in state;

// On a phone the logged-out pages open like an app: the showcase first, with buttons that lead
// to the form. Opening the form adds a history entry, so the phone's back button returns to the
// showcase. On wide screens both are on the page and the step changes nothing. Pages that go
// straight to a form (`formOnly`, e.g. a reset-password link) keep it open on the next ones.
export function useAuthStep(formOnly: boolean) {
  const location = useLocation();
  const navigationType = useNavigationType();
  const navigate = useNavigate();
  const [formOpen, setFormOpen] = useState(() => isForm(location.state));

  useEffect(() => {
    if (navigationType === NavigationType.Pop) setFormOpen(isForm(location.state));
  }, [location, navigationType]);

  useEffect(() => {
    if (formOnly) setFormOpen(true);
  }, [formOnly]);

  const openForm = useCallback(
    (pathname: string) => {
      setFormOpen(true);
      navigate({ pathname, search: location.search }, { state: { authForm: true } });
    },
    [navigate, location.search]
  );

  const closeForm = useCallback(() => setFormOpen(false), []);

  const step: AuthStep = formOpen || formOnly ? 'form' : 'welcome';
  return { step, openForm, closeForm };
}
