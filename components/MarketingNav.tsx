'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Menu, X, ArrowUpRight } from 'lucide-react';

const links = [
  { href: '#method', label: 'Method' },
  { href: '#holdings', label: 'Holdings' },
  { href: '#pricing', label: 'Pricing' },
];

export default function MarketingNav() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-brass/10 bg-ink/80 backdrop-blur-md">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Link href="/" className="flex items-center gap-2">
          <span className="font-display text-xl tracking-tight text-parchment">
            Meridian
          </span>
          <span className="h-1 w-1 rounded-full bg-brass" />
        </Link>

        <div className="hidden items-center gap-8 md:flex">
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="text-sm text-mist transition-colors hover:text-parchment"
            >
              {l.label}
            </a>
          ))}
        </div>

        <div className="hidden items-center gap-3 md:flex">
          <Link
            href="/login"
            className="text-sm text-mist transition-colors hover:text-parchment"
          >
            Sign in
          </Link>
          <Link
            href="/login"
            className="group flex items-center gap-1.5 rounded-full bg-brass px-4 py-2 text-sm font-medium text-ink transition-all hover:bg-brass-bright"
          >
            Open an account
            <ArrowUpRight
              size={15}
              className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            />
          </Link>
        </div>

        <button
          className="text-parchment md:hidden"
          onClick={() => setOpen(!open)}
          aria-label="Toggle menu"
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </nav>

      {open && (
        <div className="border-t border-brass/10 px-6 py-4 md:hidden">
          <div className="flex flex-col gap-4">
            {links.map((l) => (
              <a
                key={l.href}
                href={l.href}
                className="text-sm text-mist"
                onClick={() => setOpen(false)}
              >
                {l.label}
              </a>
            ))}
            <Link href="/login" className="text-sm text-parchment">
              Sign in
            </Link>
            <Link
              href="/login"
              className="rounded-full bg-brass px-4 py-2 text-center text-sm font-medium text-ink"
            >
              Open an account
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
