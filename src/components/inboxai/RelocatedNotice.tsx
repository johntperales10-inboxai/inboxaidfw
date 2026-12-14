import { useEffect, useState } from "react";
import { CANONICAL_ORIGIN, isOldHost } from "@/lib/domain-redirect";

const SUPPORT_EMAIL = "herusoaidfw@gmail.com";

// Shown only on the old inboxaidfw.com domain. It covers the whole page and cannot be
// closed, so the old site can be seen but not used.
export function RelocatedNotice() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!isOldHost(window.location.hostname)) return;
    // Let AI-assistant connection approvals and sign-in returns finish on the old domain.
    const path = window.location.pathname;
    if (path.startsWith("/.lovable/") || path.startsWith("/auth/")) return;
    setShow(true);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  if (!show) return null;
  const newUrl = CANONICAL_ORIGIN + window.location.pathname + window.location.search;

  return (
    <div
      className="fixed inset-0 z-[2147483647] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="relocated-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-7 text-center text-card-foreground shadow-2xl">
        <img src="/heruso-icon.svg" alt="" width={56} height={56} className="mx-auto mb-4 dark:hidden" />
        <img src="/heruso-icon-dark.svg" alt="" width={56} height={56} className="mx-auto mb-4 hidden dark:block" />
        <h2 id="relocated-title" className="text-xl font-semibold text-foreground">
          We have moved
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Due to concerns, we have relocated to{" "}
          <a href={newUrl} className="font-medium text-primary underline underline-offset-2">
            www.herusoai.com
          </a>
          . Your subscriptions will carry over. The only thing that changed is the site location.
          If you have any questions or issues, email{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`} className="font-medium text-primary underline underline-offset-2">
            {SUPPORT_EMAIL}
          </a>
          .
        </p>
        <a
          href={newUrl}
          className="mt-6 inline-flex w-full items-center justify-center rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Go to www.herusoai.com
        </a>
      </div>
    </div>
  );
}
