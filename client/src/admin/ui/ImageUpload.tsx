import { useId, useRef, useState, type DragEvent } from 'react';
import { ImagePlus, Link2, Loader2, RefreshCw, Trash2 } from 'lucide-react';
import clsx from 'clsx';
import { api } from '@/lib/api';
import { describeError } from '../lib/errors';
import type { UploadedImage } from '../lib/types';
import { Button } from './Button';
import { Input } from './Field';

const MAX_BYTES = 8 * 1024 * 1024;
const ACCEPT = 'image/jpeg,image/png,image/webp,image/avif,image/gif';

export async function uploadImage(file: File) {
  if (!ACCEPT.split(',').includes(file.type)) throw new Error('Upload a JPG, PNG, WebP, AVIF or GIF image');
  if (file.size > MAX_BYTES) throw new Error('Images must be 8 MB or smaller');
  const fd = new FormData();
  fd.append('file', file);
  return api<UploadedImage>('/admin/uploads', { method: 'POST', body: fd });
}

export const isValidImageUrl = (v: string) => v === '' || v.startsWith('/uploads/') || /^https:\/\/\S+$/.test(v);

type Props = {
  value: string;
  onChange: (url: string, meta?: UploadedImage) => void;
  label?: string;
  hint?: string;
  allowUrl?: boolean;
  aspect?: 'video' | 'square' | 'wide';
  disabled?: boolean;
  error?: string;
  className?: string;
};

export function ImageUpload({ value, onChange, label, hint, allowUrl = true, aspect = 'video', disabled, error, className }: Props) {
  const inputId = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);
  const [urlDraft, setUrlDraft] = useState('');
  const [showUrl, setShowUrl] = useState(false);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setLocalError(null);
    setBusy(true);
    try {
      const img = await uploadImage(file);
      onChange(img.url, img);
    } catch (e) {
      setLocalError(describeError(e));
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDrag(false);
    if (!disabled) void handleFile(e.dataTransfer.files?.[0]);
  };

  const applyUrl = () => {
    const v = urlDraft.trim();
    if (!isValidImageUrl(v) || !v) {
      setLocalError('Use a full https:// image address');
      return;
    }
    setLocalError(null);
    onChange(v);
    setUrlDraft('');
    setShowUrl(false);
  };

  const ratio = aspect === 'square' ? 'aspect-square' : aspect === 'wide' ? 'aspect-[21/9]' : 'aspect-video';
  const err = localError ?? error;

  return (
    <div className={clsx('min-w-0', className)}>
      {label && (
        <p id={`${inputId}-label`} className="mb-1.5 text-[0.8125rem] font-semibold text-ink">
          {label}
        </p>
      )}
      <input ref={fileRef} id={inputId} type="file" accept={ACCEPT} className="sr-only" tabIndex={-1} disabled={disabled || busy} onChange={(e) => void handleFile(e.target.files?.[0])} aria-labelledby={label ? `${inputId}-label` : undefined} />
      {value ? (
        <div className="overflow-hidden rounded-lg border border-latte bg-cream/50">
          <div className={clsx('relative w-full bg-cream', ratio, aspect === 'square' && 'max-w-56')}>
            <img src={value} alt="" className="absolute inset-0 size-full object-cover" />
            {busy && (
              <div className="absolute inset-0 grid place-items-center bg-paper/70">
                <Loader2 className="size-5 animate-spin text-caramel-deep" aria-label="Uploading" />
              </div>
            )}
          </div>
          {!disabled && (
            <div className="flex flex-wrap items-center gap-1.5 border-t border-latte/70 bg-paper px-2 py-1.5">
              <Button size="sm" variant="ghost" icon={<RefreshCw className="size-3.5" />} onClick={() => fileRef.current?.click()} disabled={busy}>
                Replace
              </Button>
              {allowUrl && (
                <Button size="sm" variant="ghost" icon={<Link2 className="size-3.5" />} onClick={() => setShowUrl((s) => !s)} disabled={busy}>
                  Use URL
                </Button>
              )}
              <Button size="sm" variant="ghost" icon={<Trash2 className="size-3.5" />} onClick={() => onChange('')} disabled={busy} className="ml-auto hover:text-nonveg">
                Remove
              </Button>
            </div>
          )}
        </div>
      ) : (
        <button
          type="button"
          disabled={disabled || busy}
          onClick={() => fileRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={onDrop}
          aria-describedby={err ? `${inputId}-err` : undefined}
          className={clsx(
            'flex w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-4 py-7 text-center transition-colors disabled:cursor-not-allowed disabled:opacity-60',
            drag ? 'border-caramel bg-[#fbf3e8]' : 'border-[#d8c4ab] bg-cream/40 hover:border-caramel hover:bg-cream/70',
            err && 'border-nonveg',
          )}
        >
          {busy ? <Loader2 className="size-5 animate-spin text-caramel-deep" aria-hidden /> : <ImagePlus className="size-5 text-caramel-deep" aria-hidden />}
          <span className="text-sm font-semibold text-ink">{busy ? 'Uploading…' : 'Upload an image'}</span>
          <span className="text-xs text-ink-soft">Drag and drop or browse · JPG, PNG, WebP, AVIF, GIF · up to 8 MB</span>
        </button>
      )}
      {allowUrl && !disabled && (showUrl || !value) && (
        <div className="mt-2 flex gap-2">
          <Input
            type="url"
            inputMode="url"
            placeholder="Or paste an https:// image URL"
            value={urlDraft}
            onChange={(e) => setUrlDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                applyUrl();
              }
            }}
            aria-label="Image URL"
          />
          <Button size="md" onClick={applyUrl} disabled={!urlDraft.trim()}>
            Use
          </Button>
        </div>
      )}
      {hint && !err && <p className="mt-1.5 text-xs text-ink-soft">{hint}</p>}
      {err && (
        <p id={`${inputId}-err`} role="alert" className="mt-1.5 text-xs font-medium text-nonveg">
          {err}
        </p>
      )}
    </div>
  );
}
