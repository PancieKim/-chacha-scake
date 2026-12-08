import { SITE, whatsappLink } from '@chachas/shared';
import { useSeo } from '../lib/seo';

/** Plain-language privacy notice. It describes what this site really does with personal information. */
export function PrivacyPage() {
  useSeo(
    `Privacy notice | ${SITE.name}`,
    `How ${SITE.name} collects, uses and protects your personal information, and how to ask for it to be corrected or deleted.`,
  );
  return (
    <main>
      <section>
        <div className="wrap prose">
          <span className="eye">Privacy notice</span>
          <h1 className="vt">How we look after your information.</h1>
          <p>
            {SITE.name} (“we”) is a small cake business in Kenya. This page explains what personal
            information this website collects, why, and what you can ask us to do with it. We follow
            the Kenya Data Protection Act, 2019. Last updated 7 December 2026.
          </p>

          <h2>What we collect, and why</h2>
          <ul>
            <li>
              <b>Cake requests.</b> The details you choose (occasion, size, flavour, colour,
              inscription, date needed), your phone number, your name if you give it, and any
              pictures you upload. We use them only to prepare and send you a quotation and to make
              and deliver your order.
            </li>
            <li>
              <b>Reviews.</b> Your name, rating and message. With your review we show your name and
              the message on our website once we have approved it.
            </li>
            <li>
              <b>Newsletter.</b> Your email address, so we can send you news about cakes and offers
              when we have some. You can ask us to remove it at any time.
            </li>
            <li>
              <b>Messages on WhatsApp, phone or email.</b> If you contact us there, that is handled
              by those services under their own privacy terms.
            </li>
          </ul>

          <h2>Pictures you upload</h2>
          <p>
            Pictures are checked and re-saved when you upload them, which removes hidden details
            such as the location stored in some phone photos. They are kept private: only we can see
            them, and they are never shown on the website.
          </p>

          <h2>What we do not do</h2>
          <p>
            We do not sell your information. We do not use advertising or tracking cookies, and this
            website does not run analytics that follow you around. The only cookie is a sign-in
            cookie used by the site owner in the admin area.
          </p>

          <h2>Who can see it</h2>
          <p>
            Only {SITE.name}. We use hosting and database providers to run the website; they process
            the information for us and may not use it for their own purposes.
          </p>

          <h2>How long we keep it</h2>
          <p>
            We keep requests and pictures for as long as we need them to serve you and keep our
            business records, and we delete them when you ask. We keep newsletter addresses until
            you ask us to remove yours.
          </p>

          <h2>Your rights</h2>
          <p>
            You can ask to see the information we hold about you, correct it, delete it, or stop us
            using it for something you agreed to. Contact us (below) and we will reply promptly. If
            you are not happy with how we handle your information, you can complain to the Office of
            the Data Protection Commissioner in Kenya.
          </p>

          <h2>Contact</h2>
          <p>
            Email <a href={`mailto:${SITE.email}`}>{SITE.email}</a> or message us on{' '}
            <a
              href={whatsappLink("Hello, I'd like to ask about my personal information.")}
              target="_blank"
              rel="noopener"
            >
              WhatsApp {SITE.phoneDisplay}
            </a>
            .
          </p>
        </div>
      </section>
    </main>
  );
}
