'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { User, Mail, Lock, ArrowRight, Loader2, CheckCircle2, XCircle } from 'lucide-react';
import GrowthRing from '@/components/GrowthRing';
import { useAuth } from '@/contexts/AuthContext';

type FormErrors = {
  name?: string;
  email?: string;
  password?: string;
};

type FormTouched = {
  name: boolean;
  email: boolean;
  password: boolean;
};

const passwordRequirements = [
  { label: 'At least 8 characters', test: (p: string) => p.length >= 8 },
  { label: 'One uppercase letter', test: (p: string) => /[A-Z]/.test(p) },
  { label: 'One lowercase letter', test: (p: string) => /[a-z]/.test(p) },
  { label: 'One number', test: (p: string) => /[0-9]/.test(p) },
];

export default function SignupPage() {
  const router = useRouter();
  const { register } = useAuth();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<FormTouched>({
    name: false,
    email: false,
    password: false,
  });
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>(
    'idle'
  );
  const [errorMessage, setErrorMessage] = useState('');

  function validateField(field: keyof typeof formData): string | undefined {
    switch (field) {
      case 'name':
        if (!formData.name.trim()) return 'Name is required';
        if (formData.name.length < 2) return 'Name must be at least 2 characters';
        break;
      case 'email':
        if (!formData.email.trim()) return 'Email is required';
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(formData.email)) return 'Invalid email address';
        break;
      case 'password':
        if (!formData.password) return 'Password is required';
        if (formData.password.length < 8) return 'Password must be at least 8 characters';
        if (!/[A-Z]/.test(formData.password))
          return 'Password must contain at least one uppercase letter';
        if (!/[a-z]/.test(formData.password))
          return 'Password must contain at least one lowercase letter';
        if (!/[0-9]/.test(formData.password))
          return 'Password must contain at least one number';
        break;
    }
    return undefined;
  }

  function validateAll(): FormErrors {
    return {
      name: validateField('name'),
      email: validateField('email'),
      password: validateField('password'),
    };
  }

  function handleBlur(field: keyof typeof formData) {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const fieldError = validateField(field);
    setErrors((prev) => ({ ...prev, [field]: fieldError }));
  }

  function handleChange(field: keyof typeof formData, value: string) {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (touched[field]) {
      const fieldError = validateField(field);
      setErrors((prev) => ({ ...prev, [field]: fieldError }));
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const allTouched: FormTouched = { name: true, email: true, password: true };
    setTouched(allTouched);

    const allErrors = validateAll();
    setErrors(allErrors);

    const hasErrors = Object.values(allErrors).some((error) => error !== undefined);

    if (hasErrors) {
      setStatus('idle');
      return;
    }

    setStatus('loading');
    setErrorMessage('');

    try {
      await register(formData.name, formData.email, formData.password);
      setStatus('success');
      setTimeout(() => router.push('/dashboard'), 1200);
    } catch (error) {
      setStatus('error');
      setErrorMessage(error instanceof Error ? error.message : 'Registration failed');
      setStatus('idle');
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-ink px-6 py-12">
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
          <span className="font-display text-lg text-parchment">Meridian</span>
          <span className="h-1 w-1 rounded-full bg-brass" />
        </Link>

        <h1 className="mt-8 font-display text-2xl text-parchment">
          Create your account
        </h1>
        <p className="mt-2 text-sm text-mist">
          Begin your journey toward measured, seasonal growth.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-5">
          <div>
            <label
              htmlFor="name"
              className="mb-1.5 block text-xs uppercase tracking-wide text-mist"
            >
              Full Name
            </label>
            <div
              className={`flex items-center gap-2.5 rounded-lg border bg-ink px-3.5 py-3 transition-colors focus-within:border-brass ${
                touched.name && errors.name ? 'border-loss' : 'border-brass/20'
              }`}
            >
              <User size={16} className="text-mist" />
              <input
                id="name"
                type="text"
                value={formData.name}
                onChange={(e) => handleChange('name', e.target.value)}
                onBlur={() => handleBlur('name')}
                placeholder="Your name"
                autoComplete="name"
                className="w-full bg-transparent text-sm text-parchment outline-none placeholder:text-mist/50"
              />
            </div>
            <AnimatePresence>
              {touched.name && errors.name && (
                <motion.p
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mt-1.5 text-xs text-loss"
                >
                  {errors.name}
                </motion.p>
              )}
            </AnimatePresence>
          </div>

          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-xs uppercase tracking-wide text-mist"
            >
              Email
            </label>
            <div
              className={`flex items-center gap-2.5 rounded-lg border bg-ink px-3.5 py-3 transition-colors focus-within:border-brass ${
                touched.email && errors.email ? 'border-loss' : 'border-brass/20'
              }`}
            >
              <Mail size={16} className="text-mist" />
              <input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => handleChange('email', e.target.value)}
                onBlur={() => handleBlur('email')}
                placeholder="you@domain.com"
                autoComplete="email"
                className="w-full bg-transparent text-sm text-parchment outline-none placeholder:text-mist/50"
              />
            </div>
            <AnimatePresence>
              {touched.email && errors.email && (
                <motion.p
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mt-1.5 text-xs text-loss"
                >
                  {errors.email}
                </motion.p>
              )}
            </AnimatePresence>
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-xs uppercase tracking-wide text-mist"
            >
              Password
            </label>
            <div
              className={`flex items-center gap-2.5 rounded-lg border bg-ink px-3.5 py-3 transition-colors focus-within:border-brass ${
                touched.password && errors.password ? 'border-loss' : 'border-brass/20'
              }`}
            >
              <Lock size={16} className="text-mist" />
              <input
                id="password"
                type="password"
                value={formData.password}
                onChange={(e) => handleChange('password', e.target.value)}
                onBlur={() => handleBlur('password')}
                placeholder="••••••••"
                autoComplete="new-password"
                className="w-full bg-transparent text-sm text-parchment outline-none placeholder:text-mist/50"
              />
            </div>
            <AnimatePresence>
              {touched.password && errors.password && (
                <motion.p
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mt-1.5 text-xs text-loss"
                >
                  {errors.password}
                </motion.p>
              )}
            </AnimatePresence>
            <div className="mt-3 space-y-1.5">
              {passwordRequirements.map((req) => {
                const isMet = req.test(formData.password);
                return (
                  <div
                    key={req.label}
                    className={`flex items-center gap-2 text-xs transition-colors ${
                      isMet ? 'text-gain' : 'text-mist/50'
                    }`}
                  >
                    {isMet ? (
                      <CheckCircle2 size={13} />
                    ) : (
                      <XCircle size={13} />
                    )}
                    {req.label}
                  </div>
                );
              })}
            </div>
          </div>

          {status === 'error' && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-lg border border-loss/20 bg-loss/10 px-4 py-3 text-xs text-loss"
            >
              {errorMessage}
            </motion.div>
          )}

          <button
            type="submit"
            disabled={status === 'loading' || status === 'success'}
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
                  Create account <ArrowRight size={15} />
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
                  <Loader2 size={15} className="animate-spin" /> Creating
                  account
                </motion.span>
              )}
              {status === 'success' && (
                <motion.span
                  key="success"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex items-center gap-2"
                >
                  Account created ✓
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        </form>

        <p className="mt-8 text-center text-xs text-mist">
          Already have an account?{' '}
          <Link href="/login" className="text-brass hover:text-brass-bright">
            Sign in
          </Link>
        </p>
      </motion.div>
    </main>
  );
}
