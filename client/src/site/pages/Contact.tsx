import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@tanstack/react-query';
import { Check, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { api, ApiError, errorMessage } from '@/lib/api';
import { formatPhone, fullAddress, telHref, waHref } from '@/lib/format';
import { useSite } from '../hooks/data';
import { PREVIEW } from '@/lib/preview';
import { Seo } from '../components/Seo';
import { PageHeader } from '../components/PageHeader';
import { PageState } from '../components/PageState';
import { Visit } from '../sections/HomeSections';
import { useRestaurantJsonLd } from '../components/RestaurantJsonLd';

const schema = z
  .object({
    name: z.string().trim().min(2, 'Please enter your name').max(80),
    email: z.union([z.string().trim().email('Enter a valid email'), z.literal('')]),
    phone: z.union([z.string().trim().regex(/^(\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}$|^\+\d[\d\s-]{7,16}$/, 'Enter a valid mobile number'), z.literal('')]),
    subject: z.string().trim().max(120),
    message: z.string().trim().min(10, 'Tell us a little more (10+ characters)').max(2000),
    website: z.string().max(0),
  })
  .refine((d) => d.email || d.phone, { message: 'Add an email or phone so we can reply', path: ['email'] });
type Form = z.infer<typeof schema>;

export default function Contact() {
  const site = useSite();
  const jsonLd = useRestaurantJsonLd();
  const form = useForm<Form>({ resolver: zodResolver(schema), defaultValues: { name: '', email: '', phone: '', subject: '', message: '', website: '' } });
  const send = useMutation({
    mutationFn: (v: Form) => api<{ ok: true }>('/enquiries', { method: 'POST', body: v }),
    onSuccess: () => form.reset(),
    onError: (e) => {
      if (e instanceof ApiError && e.fields) for (const [k, m] of Object.entries(e.fields)) if (m?.[0]) form.setError(k as keyof Form, { message: m[0] });
    },
  });

  if (!site.data) return <PageState query={site} />;
  const b = site.data.business;
  const err = form.formState.errors;
  const channels = [
    { icon: Phone, label: 'Call us', value: formatPhone(b.phone), href: telHref(b.phone) },
    b.whatsapp && { icon: MessageCircle, label: 'WhatsApp', value: formatPhone(b.whatsapp), href: waHref(b.whatsapp, 'Hi Coffee Casa!'), external: true },
    b.email && { icon: Mail, label: 'Email', value: b.email, href: `mailto:${b.email}` },
    { icon: MapPin, label: 'Visit', value: fullAddress(b), href: b.mapsUrl, external: true },
  ].filter(Boolean) as { icon: typeof Phone; label: string; value: string; href: string; external?: boolean }[];

  return (
    <>
      <Seo title="Contact" description={`Contact Coffee Casa: ${formatPhone(b.phone)} · ${fullAddress(b)}.`} jsonLd={jsonLd} />
      <PageHeader eyebrow="Contact" title="Say hello." intro={site.data.content.contact.intro} />

      <section className="bg-paper py-16 sm:py-24">
        <div className="container-x grid gap-14 lg:grid-cols-12">
          <ul className="grid content-start gap-3 lg:col-span-5">
            {channels.map((c) => (
              <li key={c.label}>
                <a href={c.href} {...(c.external && { target: '_blank', rel: 'noopener noreferrer' })} className="group flex items-start gap-5 rounded-[2px] bg-cream p-6 transition-colors hover:bg-latte/70">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-espresso text-caramel transition-transform duration-500 group-hover:scale-110">
                    <c.icon size={18} aria-hidden />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-ink-soft">{c.label}</span>
                    <span className="mt-1 block font-display text-2xl leading-snug">{c.value}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>

          <div className="lg:col-span-7">
            {PREVIEW ? (
              <div className="rounded-[2px] bg-cream p-8 sm:p-12">
                <h2 className="font-display text-3xl">Send us a message</h2>
                <p className="lede mt-4">This is a preview of the new website, so the message form is switched off. Please call, WhatsApp or visit us using the details here.</p>
              </div>
            ) : send.isSuccess ? (
              <div className="grid min-h-full place-items-center rounded-[2px] bg-cream p-10 text-center" role="status">
                <div>
                  <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-caramel text-paper"><Check /></span>
                  <h2 className="display-md mt-6">Thank you — message received.</h2>
                  <p className="lede mt-3">Our team will get back to you soon.</p>
                  <button className="btn btn-ghost-dark mt-8" onClick={() => send.reset()}>Send another message</button>
                </div>
              </div>
            ) : (
              <form onSubmit={form.handleSubmit((v) => send.mutate(v))} noValidate className="grid gap-5 sm:grid-cols-2">
                <h2 className="font-display text-3xl sm:col-span-2">Send us a message</h2>
                <label className="block sm:col-span-2">
                  <span className="field-label">Name</span>
                  <input className="field" autoComplete="name" {...form.register('name')} aria-invalid={!!err.name} />
                  {err.name && <span className="field-error block">{err.name.message}</span>}
                </label>
                <label className="block">
                  <span className="field-label">Email</span>
                  <input className="field" type="email" autoComplete="email" {...form.register('email')} aria-invalid={!!err.email} />
                  {err.email && <span className="field-error block">{err.email.message}</span>}
                </label>
                <label className="block">
                  <span className="field-label">Phone</span>
                  <input className="field" type="tel" autoComplete="tel" {...form.register('phone')} aria-invalid={!!err.phone} />
                  {err.phone && <span className="field-error block">{err.phone.message}</span>}
                </label>
                <label className="block sm:col-span-2">
                  <span className="field-label">Subject (optional)</span>
                  <input className="field" {...form.register('subject')} placeholder="Events, feedback, large groups…" />
                </label>
                <label className="block sm:col-span-2">
                  <span className="field-label">Message</span>
                  <textarea className="field min-h-36 resize-y" rows={5} {...form.register('message')} aria-invalid={!!err.message} />
                  {err.message && <span className="field-error block">{err.message.message}</span>}
                </label>
                <input type="text" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden {...form.register('website')} />
                {send.isError && !(send.error instanceof ApiError && send.error.fields) && <p role="alert" className="text-sm text-nonveg sm:col-span-2">{errorMessage(send.error)}</p>}
                <div className="sm:col-span-2">
                  <button className="btn btn-dark" disabled={send.isPending}>{send.isPending ? 'Sending…' : 'Send message'}</button>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>
      <Visit site={site.data} />
    </>
  );
}
