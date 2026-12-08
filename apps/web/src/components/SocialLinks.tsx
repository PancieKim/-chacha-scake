import { SOCIAL } from '@chachas/shared';
import { useSite } from '../lib/queries';

/**
 * Shows each handle exactly as given. It links only when a real profile URL for that platform is
 * configured (SOCIAL_LINKS), so we never publish a guessed, possibly wrong address.
 */
export function SocialLinks() {
  const { data: site } = useSite();
  return (
    <>
      {SOCIAL.map((s) => {
        const label = `${s.platform}: ${s.handle}`;
        const url = site?.social.find((u) =>
          new URL(u).hostname.replace(/^www\./, '').endsWith(s.domain),
        );
        return url ? (
          <a key={s.platform} href={url} rel="me noopener" target="_blank">
            {label}
          </a>
        ) : (
          <span key={s.platform} className="soc">
            {label}
          </span>
        );
      })}
    </>
  );
}
