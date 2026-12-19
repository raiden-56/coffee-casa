import { useSite } from '../hooks/data';
import { Seo } from '../components/Seo';
import { PageHeader } from '../components/PageHeader';
import { formatPhone, fullAddress } from '@/lib/format';

/**
 * Plain-language notices describing what THIS website actually does with data.
 * Have them reviewed by the business's legal adviser before launch.
 */
export default function Legal({ kind }: { kind: 'privacy' | 'terms' }) {
  const { data } = useSite();
  const b = data?.business;
  const contact = b ? `${b.name}, ${fullAddress(b)} · ${formatPhone(b.phone)}${b.email ? ` · ${b.email}` : ''}` : 'Coffee Casa';
  const privacy = kind === 'privacy';
  return (
    <>
      <Seo title={privacy ? 'Privacy Policy' : 'Terms & Conditions'} />
      <PageHeader eyebrow="Legal" title={privacy ? 'Privacy Policy' : 'Terms & Conditions'} />
      <article className="bg-paper py-16 sm:py-24">
        <div className="container-x max-w-3xl space-y-6 text-[1.05rem] leading-relaxed text-ink-soft [&_h2]:mt-12 [&_h2]:font-display [&_h2]:text-3xl [&_h2]:text-espresso">
          {privacy ? (
            <>
              <p>This notice explains what information the Coffee Casa website collects and how it is used.</p>
              <h2>What we collect</h2>
              <p><b>Table reservations:</b> your name, mobile number, optional email, the date, time and party size, and any special requests you add.</p>
              <p><b>Contact messages:</b> your name, the email and/or phone you provide, and your message.</p>
              <p><b>Technical data:</b> our servers record IP addresses briefly to protect the site from abuse (for example, rate-limiting repeated submissions).</p>
              <h2>How we use it</h2>
              <p>Only to manage your reservation or reply to your message, and to keep the website secure. We do not sell your information or use it for advertising.</p>
              <h2>Cookies</h2>
              <p>The public website does not set tracking or advertising cookies. A single essential cookie is used only when our staff sign in to the admin area. Embedded Google Maps may set its own cookies under Google’s policies.</p>
              <h2>Retention &amp; your choices</h2>
              <p>Reservation and enquiry records are kept only as long as needed for café operations. You can ask us to access, correct or delete your information using the contact details below.</p>
            </>
          ) : (
            <>
              <p>By using this website or requesting a reservation, you agree to these terms.</p>
              <h2>Reservations</h2>
              <p>Online bookings are requests until our team confirms them. Availability shown online reflects bookings already received and the seating limits set by the café. For large groups, please call us.</p>
              <p>If your plans change, please cancel through the “Manage a booking” page or call us so we can offer the table to other guests.</p>
              <h2>Menu &amp; prices</h2>
              <p>Menu items, prices and availability are shown in good faith and may change without notice. Photographs may be representative. Please tell our team about any allergies or dietary needs before ordering.</p>
              <h2>Website use</h2>
              <p>Please don’t misuse the website, submit false bookings or attempt to access the admin area without permission.</p>
            </>
          )}
          <h2>Contact</h2>
          <p>{contact}</p>
        </div>
      </article>
    </>
  );
}
