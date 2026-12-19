import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { FieldValues, UseFormSetError } from 'react-hook-form';
import { api, ApiError } from '@/lib/api';
import { applyServerErrors, describeError } from '../../lib/errors';
import { keys } from '../../lib/queries';
import type { AdminSettings } from '../../lib/types';
import { useToast } from '../../ui/Toast';

type Key = 'business' | 'hours' | 'reservations' | 'social';
const LABEL: Record<Key, string> = { business: 'Business details', hours: 'Opening hours', reservations: 'Reservation rules', social: 'Social links' };

export function useSaveSetting<K extends Key, F extends FieldValues>(key: K, setError: UseFormSetError<F>, onSaved: (v: AdminSettings[K]) => void) {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: (value: AdminSettings[K]) => api<AdminSettings[K]>(`/admin/settings/${key}`, { method: 'PUT', body: value }),
    onSuccess: (saved) => {
      qc.setQueryData<AdminSettings>(keys.settings, (prev) => (prev ? { ...prev, [key]: saved } : prev));
      void qc.invalidateQueries({ queryKey: ['admin', 'availability'] });
      toast.success(`${LABEL[key]} saved`);
      onSaved(saved);
    },
    onError: (e) => {
      if (e instanceof ApiError && e.fields) {
        const unmapped = applyServerErrors(e, setError);
        if (unmapped.length) toast.error('Please check the form', unmapped.join(' · '));
        else toast.error('Please check the highlighted fields');
      } else toast.error(`Could not save ${LABEL[key].toLowerCase()}`, describeError(e));
    },
  });
}
