import { useState, useCallback } from 'react';

interface GuestModalOptions {
  title?: string;
  message?: string;
}

export function useGuestModal() {
  const [visible, setVisible] = useState(false);
  const [options, setOptions] = useState<GuestModalOptions>({});

  const showGuestModal = useCallback((opts?: GuestModalOptions) => {
    setOptions(opts ?? {});
    setVisible(true);
  }, []);

  const hideGuestModal = useCallback(() => {
    setVisible(false);
  }, []);

  return {
    visible,
    options,
    showGuestModal,
    hideGuestModal,
  };
}
