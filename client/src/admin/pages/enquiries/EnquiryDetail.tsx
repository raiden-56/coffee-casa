import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, Mail, MessageCircle, Phone, Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import { formatDateTime, formatPhone, telHref, waHref } from '@/lib/format';
import { describeError } from '../../lib/errors';
import { ENQUIRY_STATUS, ENQUIRY_STATUSES } from '../../lib/format';
import { keys } from '../../lib/queries';
import type { Enquiry, EnquiryStatus, Paginated } from '../../lib/types';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';
import { ConfirmDialog } from '../../ui/ConfirmDialog';
import { Field, Textarea } from '../../ui/Field';
import { Segmented } from '../../ui/Tabs';
import { useToast } from '../../ui/Toast';

export function EnquiryDetail({ enquiry: e, onDeleted, compact }: { enquiry: Enquiry; onDeleted: () => void; compact?: boolean }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [notes, setNotes] = useState(e.notes ?? '');
  const [confirmDelete, setConfirmDelete] = useState(false);
  useEffect(() => setNotes(e.notes ?? ''), [e.id, e.notes]);

  const patchCache = (updated: Enquiry) => {
    qc.setQueriesData<Paginated<Enquiry>>({ queryKey: keys.enquiries }, (old) => (old ? { ...old, rows: old.rows.map((r) => (r.id === updated.id ? updated : r)) } : old));
  };

  const update = useMutation({
    mutationFn: (body: { status?: EnquiryStatus; notes?: string | null }) => api<Enquiry>(`/admin/enquiries/${e.id}`, { method: 'PATCH', body }),
    onSuccess: (updated, body) => {
      patchCache(updated);
      toast.success(body.status ? `Marked ${ENQUIRY_STATUS[body.status].label.toLowerCase()}` : 'Notes saved');
      void qc.invalidateQueries({ queryKey: keys.enquiries });
      void qc.invalidateQueries({ queryKey: keys.dashboard });
    },
    onError: (err) => toast.error('Could not update enquiry', describeError(err)),
  });

  const del = useMutation({
    mutationFn: () => api(`/admin/enquiries/${e.id}`, { method: 'DELETE' }),
    onSuccess: () => {
      toast.success('Enquiry deleted');
      setConfirmDelete(false);
      void qc.invalidateQueries({ queryKey: keys.enquiries });
      void qc.invalidateQueries({ queryKey: keys.dashboard });
      onDeleted();
    },
    onError: (err) => toast.error('Could not delete enquiry', describeError(err)),
  });

  return (
    <div className="space-y-5">
      {!compact && (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-ink">{e.name}</h2>
            <p className="text-xs text-ink-soft">Received {formatDateTime(e.createdAt)}</p>
          </div>
          <Badge tone={ENQUIRY_STATUS[e.status].tone}>{ENQUIRY_STATUS[e.status].label}</Badge>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {e.phone && (
          <>
            <a href={telHref(e.phone)} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-latte bg-paper px-2.5 text-[0.8125rem] font-medium text-ink hover:border-caramel hover:text-caramel-deep">
              <Phone className="size-3.5" aria-hidden />
              {formatPhone(e.phone)}
            </a>
            <a href={waHref(e.phone)} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center gap-1.5 rounded-md border border-latte bg-paper px-2.5 text-[0.8125rem] font-medium text-ink hover:border-caramel hover:text-caramel-deep">
              <MessageCircle className="size-3.5" aria-hidden />
              WhatsApp
            </a>
          </>
        )}
        {e.email && (
          <a href={`mailto:${e.email}?subject=${encodeURIComponent(`Re: ${e.subject || 'Your message to Coffee Casa'}`)}`} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-latte bg-paper px-2.5 text-[0.8125rem] font-medium text-ink hover:border-caramel hover:text-caramel-deep">
            <Mail className="size-3.5" aria-hidden />
            {e.email}
          </a>
        )}
      </div>

      <section className="rounded-lg border border-latte bg-cream/30 p-4">
        {e.subject && <p className="mb-2 text-sm font-semibold text-ink">{e.subject}</p>}
        <p className="text-sm leading-relaxed break-words whitespace-pre-line text-ink">{e.message}</p>
      </section>

      <div>
        <p className="mb-1.5 text-[0.8125rem] font-semibold text-ink">Status</p>
        <Segmented label="Enquiry status" value={e.status} onChange={(status) => status !== e.status && update.mutate({ status })} items={ENQUIRY_STATUSES.map((s) => ({ value: s, label: ENQUIRY_STATUS[s].label }))} />
      </div>

      <div>
        <Field label="Internal notes" hint="Only visible to staff." counter={{ value: notes.length, max: 2000 }}>
          {(p) => <Textarea rows={3} maxLength={2000} {...p} value={notes} onChange={(ev) => setNotes(ev.target.value)} />}
        </Field>
        <div className="mt-2 flex justify-end">
          <Button size="sm" onClick={() => update.mutate({ notes: notes.trim() || null })} disabled={notes === (e.notes ?? '') || update.isPending}>
            Save notes
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-latte/70 pt-4">
        <Button variant="ghost" icon={<Trash2 className="size-4" />} onClick={() => setConfirmDelete(true)} className="hover:text-nonveg">
          Delete
        </Button>
        {e.status !== 'RESOLVED' && (
          <Button variant="primary" className="ml-auto" icon={<Check className="size-4" />} onClick={() => update.mutate({ status: 'RESOLVED' })} loading={update.isPending}>
            Mark resolved
          </Button>
        )}
      </div>

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => del.mutate()}
        loading={del.isPending}
        title="Delete this enquiry?"
        description={`The message from ${e.name} will be permanently removed. Consider marking it resolved instead.`}
        confirmLabel="Delete enquiry"
      />
    </div>
  );
}
