import type { ReactNode } from 'react';
import { Controller, get, useFieldArray, useFormContext, useWatch } from 'react-hook-form';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { Button, IconButton } from '../../ui/Button';
import { Field, Input, Textarea } from '../../ui/Field';
import { ImageUpload, isValidImageUrl } from '../../ui/ImageUpload';
import { Switch } from '../../ui/Switch';

/** Text input bound to a path in the surrounding content form, with a live character counter. */
export function CText({ name, label, max, rows, hint, placeholder, required }: { name: string; label: string; max: number; rows?: number; hint?: ReactNode; placeholder?: string; required?: boolean }) {
  const { register, control, formState } = useFormContext();
  const value = (useWatch({ control, name }) as string | undefined) ?? '';
  const error = (get(formState.errors, name) as { message?: string } | undefined)?.message;
  const rules = {
    maxLength: { value: max, message: `Use ${max} characters or fewer` },
    ...(required && { required: `${label} is required` }),
  };
  return (
    <Field label={label} hint={hint} error={error} counter={{ value: value.length, max }} required={required}>
      {(p) => (rows ? <Textarea rows={rows} placeholder={placeholder} {...p} {...register(name, rules)} /> : <Input placeholder={placeholder} {...p} {...register(name, rules)} />)}
    </Field>
  );
}

export function CImage({ name, label, hint, aspect = 'video' }: { name: string; label: string; hint?: string; aspect?: 'video' | 'square' | 'wide' }) {
  const { control } = useFormContext();
  return (
    <Controller
      control={control}
      name={name}
      rules={{ validate: (v: string) => isValidImageUrl(v ?? '') || 'Use an uploaded image or an https:// URL' }}
      render={({ field, fieldState }) => <ImageUpload label={label} hint={hint} aspect={aspect} value={field.value ?? ''} onChange={(url) => field.onChange(url)} error={fieldState.error?.message} />}
    />
  );
}

export function CSwitch({ name, label, description }: { name: string; label: string; description?: ReactNode }) {
  const { control } = useFormContext();
  return <Controller control={control} name={name} render={({ field }) => <Switch label={label} description={description} checked={Boolean(field.value)} onChange={field.onChange} />} />;
}

/** Link fields (label + href) side by side. */
export function CLink({ name, label }: { name: string; label: string }) {
  return (
    <fieldset className="grid gap-3 rounded-lg border border-latte p-3 sm:grid-cols-2">
      <legend className="px-1 text-xs font-semibold text-ink-soft">{label}</legend>
      <CText name={`${name}.label`} label="Button text" max={40} />
      <CText name={`${name}.href`} label="Link" max={200} placeholder="/menu or https://…" hint="Site page like /menu, or a full URL." />
    </fieldset>
  );
}

/** Repeatable group (e.g. story cards). `fixed` disables add/remove for sections with an exact count. */
export function CList({ name, min = 0, max, fixed, itemLabel, newItem, render }: { name: string; min?: number; max: number; fixed?: boolean; itemLabel: (i: number) => string; newItem: () => Record<string, unknown>; render: (prefix: string, i: number) => ReactNode }) {
  const { control } = useFormContext();
  const { fields, append, remove, move } = useFieldArray({ control, name });
  return (
    <div className="grid gap-3">
      {fields.map((f, i) => (
        <div key={f.id} className="rounded-lg border border-latte bg-cream/25">
          <div className="flex items-center justify-between gap-2 border-b border-latte/70 px-3 py-1.5">
            <p className="text-xs font-semibold text-ink-soft">{itemLabel(i)}</p>
            <div className="flex">
              <IconButton label={`Move ${itemLabel(i)} up`} disabled={i === 0} onClick={() => move(i, i - 1)}>
                <ArrowUp className="size-4" />
              </IconButton>
              <IconButton label={`Move ${itemLabel(i)} down`} disabled={i === fields.length - 1} onClick={() => move(i, i + 1)}>
                <ArrowDown className="size-4" />
              </IconButton>
              {!fixed && (
                <IconButton label={`Remove ${itemLabel(i)}`} disabled={fields.length <= min} onClick={() => remove(i)} className="hover:text-nonveg">
                  <Trash2 className="size-4" />
                </IconButton>
              )}
            </div>
          </div>
          <div className="grid gap-4 p-3 sm:p-4">{render(`${name}.${i}`, i)}</div>
        </div>
      ))}
      {!fixed && (
        <div className="flex items-center gap-3">
          <Button size="sm" icon={<Plus className="size-3.5" />} disabled={fields.length >= max} onClick={() => append(newItem())}>
            Add
          </Button>
          <span className="text-xs text-ink-soft tabular-nums">
            {fields.length} of {min > 0 ? `${min}–` : 'up to '}
            {max}
          </span>
        </div>
      )}
    </div>
  );
}
