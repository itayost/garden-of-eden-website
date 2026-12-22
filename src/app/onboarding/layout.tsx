import Image from "next/image";
import Link from "next/link";

/**
 * The first screen a new trainee sees after signing in, so it sits on the
 * trainee area's paper ground and takes its card shape (`.trainee-area`).
 */
export default function OnboardingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="trainee-area min-h-dvh bg-background text-forest">
      <header className="py-5">
        <div className="container mx-auto px-4">
          <Link href="/" aria-label="Garden of Eden" className="inline-flex">
            <Image src="/logo-transparent.png" alt="" width={44} height={44} priority />
          </Link>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="outline-none container mx-auto max-w-lg px-4 pb-10">
        {children}
      </main>
    </div>
  );
}
