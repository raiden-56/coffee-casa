import type { ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { RotateCcw } from 'lucide-react';
import type { Business, Social } from '@/lib/types';
import { Button } from '../../ui/Button';
import { Field, FormSection, Input } from '../../ui/Field';
import { Panel } from '../../ui/Table';
import { useSaveSetting } from './useSaveSetting';

/** Shared frame: disabled fieldset when read-only, sticky save bar. */
export function SettingsFrame({ canEdit, dirty, saving, onReset, children, formId }: { canEdit: boolean; dirty: boolean; saving: boolean; onReset: () => void; children: ReactNode; formId: string }) {
  return (
    <Panel>
      <fieldset disabled={!canEdit} className="grid min-w-0 gap-8 px-4 py-5 sm:px-6">
        {children}
      </fieldset>
      {canEdit && (
        <div className="sticky bottom-0 flex items-center justify-end gap-2 rounded-b-[10px] border-t border-latte/70 bg-paper/95 px-4 py-3 backdrop-blur-sm sm:px-6">
          {dirty && <p className="mr-auto text-xs font-medium text-[#80520a]">Unsaved changes</p>}
          <Button variant="ghost" icon={<RotateCcw className="size-3.5" />} onClick={onReset} disabled={!dirty || saving}>
            Discard
          </Button>
          <Button type="submit" form={formId} variant="primary" loading={saving} disabled={!dirty}>
            Save changes
          </Button>
        </div>
      )}
    </Panel>
  );
}

type BizValues = Omit<Business, 'latitude' | 'longitude'> & { latitude: string; longitude: string };
const toBiz = (b: Business): BizValues => ({ ...b, latitude: b.latitude === null ? '' : String(b.latitude), longitude: b.longitude === null ? '' : String(b.longitude) });

export function BusinessForm({ value, canEdit }: { value: Business; canEdit: boolean }) {
  const { register, handleSubmit, reset, setError, formState } = useForm<BizValues>({ defaultValues: toBiz(value) });
  const save = useSaveSetting('business', setError, (v) => reset(toBiz(v)));
  const e = formState.errors;
  const coord = (min: number, max: number) => ({ validate: (v: string) => v.trim() === '' || (!Number.isNaN(Number(v)) && Number(v) >= min && Number(v) <= max) || `Enter a number between ${min} and ${max}` });
  const t = (name: keyof BizValues, label: string, max: number, opts: { required?: boolean; hint?: ReactNode; type?: string; placeholder?: string; min?: number } = {}) => (
    <Field label={label} required={opts.required} hint={opts.hint} error={e[name]?.message}>
      {(p) => (
        <Input
          type={opts.type ?? 'text'}
          placeholder={opts.placeholder}
          {...p}
          {...register(name, {
            maxLength: { value: max, message: `Use ${max} characters or fewer` },
            ...(opts.required && { required: `${label} is required` }),
            ...(opts.min && { minLength: { value: opts.min, message: `Use at least ${opts.min} characters` } }),
          })}
        />
      )}
    </Field>
  );
  return (
    <form
      id="settings-business"
      noValidate
      onSubmit={handleSubmit((v) =>
        save.mutate({ ...v, latitude: v.latitude.trim() === '' ? null : Number(v.latitude), longitude: v.longitude.trim() === '' ? null : Number(v.longitude) }),
      )}
    >
      <SettingsFrame formId="settings-business" canEdit={canEdit} dirty={formState.isDirty} saving={save.isPending} onReset={() => reset()}>
        <FormSection title="Identity" description="Used in the header, footer, page titles and search results.">
          <div className="grid gap-4 sm:grid-cols-2">
            {t('name', 'Business name', 80, { required: true })}
            {t('priceRange', 'Price range', 10, { hint: 'Shown to search engines, e.g. ₹₹' })}
          </div>
          {t('tagline', 'Tagline', 160)}
        </FormSection>
        <FormSection title="Contact" description="Shown on the Contact page and used for call and WhatsApp buttons.">
          <div className="grid gap-4 sm:grid-cols-3">
            {t('phone', 'Phone', 20, { required: true, type: 'tel', min: 5, placeholder: '+91…' })}
            {t('whatsapp', 'WhatsApp', 20, { type: 'tel', hint: 'Leave empty to hide WhatsApp links.' })}
            <Field label="Email" hint="Leave empty to hide." error={e.email?.message}>
              {(p) => <Input type="email" {...p} {...register('email', { pattern: { value: /^$|^\S+@\S+\.\S+$/, message: 'Enter a valid email' } })} />}
            </Field>
          </div>
        </FormSection>
        <FormSection title="Address">
          {t('streetAddress', 'Street address', 200)}
          <div className="grid gap-4 sm:grid-cols-2">
            {t('locality', 'Locality', 100)}
            {t('city', 'City', 80)}
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {t('region', 'State / region', 80)}
            {t('postalCode', 'PIN code', 12)}
            {t('country', 'Country code', 4, { hint: 'Two-letter code, e.g. IN' })}
          </div>
        </FormSection>
        <FormSection title="Map" description="Directions link and the embedded map on the Contact page.">
          <Field label="Google Maps link" hint="The share link for directions." error={e.mapsUrl?.message}>
            {(p) => <Input type="url" placeholder="https://maps.app.goo.gl/…" {...p} {...register('mapsUrl', { validate: (v) => v === '' || /^https?:\/\/\S+$/.test(v) || 'Enter a full URL' })} />}
          </Field>
          {t('mapsEmbedQuery', 'Map search text', 200, { hint: 'What the embedded map searches for, e.g. “Coffee Casa Kalyananagar Bangalore”.' })}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Latitude" hint="Optional, improves search listings." error={e.latitude?.message}>
              {(p) => <Input inputMode="decimal" className="tabular-nums" {...p} {...register('latitude', coord(-90, 90))} />}
            </Field>
            <Field label="Longitude" error={e.longitude?.message}>
              {(p) => <Input inputMode="decimal" className="tabular-nums" {...p} {...register('longitude', coord(-180, 180))} />}
            </Field>
          </div>
        </FormSection>
      </SettingsFrame>
    </form>
  );
}

const SOCIAL: { key: keyof Social; label: string; placeholder: string }[] = [
  { key: 'instagram', label: 'Instagram', placeholder: 'https://instagram.com/…' },
  { key: 'facebook', label: 'Facebook', placeholder: 'https://facebook.com/…' },
  { key: 'youtube', label: 'YouTube', placeholder: 'https://youtube.com/@…' },
  { key: 'zomato', label: 'Zomato', placeholder: 'https://www.zomato.com/…' },
  { key: 'swiggy', label: 'Swiggy', placeholder: 'https://www.swiggy.com/…' },
  { key: 'googleReviews', label: 'Google reviews', placeholder: 'https://g.page/…' },
];

export function SocialForm({ value, canEdit }: { value: Social; canEdit: boolean }) {
  const { register, handleSubmit, reset, setError, formState } = useForm<Social>({ defaultValues: value });
  const save = useSaveSetting('social', setError, (v) => reset(v));
  return (
    <form id="settings-social" noValidate onSubmit={handleSubmit((v) => save.mutate(v))}>
      <SettingsFrame formId="settings-social" canEdit={canEdit} dirty={formState.isDirty} saving={save.isPending} onReset={() => reset()}>
        <FormSection title="Social and delivery links" description="Only filled-in links are shown on the website. Leave a field empty to hide it.">
          <div className="grid gap-4 sm:grid-cols-2">
            {SOCIAL.map((s) => (
              <Field key={s.key} label={s.label} error={formState.errors[s.key]?.message}>
                {(p) => <Input type="url" inputMode="url" placeholder={s.placeholder} {...p} {...register(s.key, { validate: (v) => v === '' || /^https:\/\/\S+$/.test(v) || 'Enter a full https:// link' })} />}
              </Field>
            ))}
          </div>
        </FormSection>
      </SettingsFrame>
    </form>
  );
}

