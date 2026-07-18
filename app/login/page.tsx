'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Mail, Lock, ArrowRight, Loader2, AlertCircle } from 'lucide-react';
import GrowthRing from '@/components/GrowthRing';
import { useAuth } from '@/contexts/AuthContext';

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>(
    'idle'
  );
  const [errorMessage, setErrorMessage] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage('');
    setStatus('loading');

    try {
      await login(email, password);
      setStatus('success');
      setTimeout(() => router.push('/dashboard'), 650);
    } catch (error) {
      setStatus('error');
      setErrorMessage(error instanceof Error ? error.message : 'Login failed');
      setStatus('idle');
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-ink px-6">
      <div className="pointer-events-none absolute -right-40 -top-40 opacity-40">
        <GrowthRing size={560} ringCount={9} />
      </div>
      <div className="pointer-events-none absolute -bottom-52 -left-52 opacity-20">
        <GrowthRing size={520} ringCount={7} />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-md rounded-2xl border border-brass/15 bg-ink-2 p-9"
      >
        <Link href="/" className="flex items-center gap-2">
          <span className="font-display text-lg text-parchment">
            Meridian
          </span>
          <span className="h-1 w-1 rounded-full bg-brass" />
        </Link>

        <h1 className="mt-8 font-display text-2xl text-parchment">
          Welcome back
        </h1>
        <p className="mt-2 text-sm text-mist">
          Sign in to see how your rings have grown.
        </p>

        {status === 'error' && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-6 flex items-center gap-2 rounded-lg border border-loss/20 bg-loss/10 px-4 py-3 text-xs text-loss"
          >
            <AlertCircle size={14} />
            {errorMessage}
          </motion.div>
        )}

        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-xs uppercase tracking-wide text-mist"
            >
              Email
            </label>
            <div className="flex items-center gap-2.5 rounded-lg border border-brass/20 bg-ink px-3.5 py-3 transition-colors focus-within:border-brass">
              <Mail size={16} className="text-mist" />
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
                className="w-full bg-transparent text-sm text-parchment outline-none placeholder:text-mist/50"
              />
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="password"
                className="block text-xs uppercase tracking-wide text-mist"
              >
                Password
              </label>
              <a href="#" className="text-xs text-brass hover:text-brass-bright">
                Forgot?
              </a>
            </div>
            <div className="flex items-center gap-2.5 rounded-lg border border-brass/20 bg-ink px-3.5 py-3 transition-colors focus-within:border-brass">
              <Lock size={16} className="text-mist" />
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-transparent text-sm text-parchment outline-none placeholder:text-mist/50"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={status !== 'idle'}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-brass py-3.5 text-sm font-medium text-ink transition-all hover:bg-brass-bright disabled:opacity-80"
          >
            <AnimatePresence mode="wait" initial={false}>
              {status === 'idle' && (
                <motion.span
                  key="idle"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex items-center gap-2"
                >
                  Sign in <ArrowRight size={15} />
                </motion.span>
              )}
              {status === 'loading' && (
                <motion.span
                  key="loading"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex items-center gap-2"
                >
                  <Loader2 size={15} className="animate-spin" /> Verifying
                </motion.span>
              )}
              {status === 'success' && (
                <motion.span
                  key="success"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex items-center gap-2"
                >
                  Welcome in ✓
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        </form>

        <p className="mt-8 text-center text-xs text-mist">
          Don't have an account?{' '}
          <Link href="/signup" className="text-brass hover:text-brass-bright">
            Sign up
          </Link>
        </p>
      </motion.div>
    </main>
  );
}
