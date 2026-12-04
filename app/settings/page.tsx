'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import DashboardShell from '@/components/DashboardShell';
import { User, Shield, Bell, CreditCard, Check, Camera } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

const tabs = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'security', label: 'Security', icon: Shield },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'billing', label: 'Billing', icon: CreditCard },
];

function Toggle({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      onClick={onChange}
      className={`relative h-6 w-11 rounded-full transition-colors ${
        checked ? 'bg-brass' : 'bg-ink border border-brass/25'
      }`}
    >
      <motion.span
        layout
        transition={{ type: 'spring', stiffness: 500, damping: 32 }}
        className="absolute top-0.5 h-5 w-5 rounded-full bg-ink-2"
        style={{ left: checked ? 22 : 2, backgroundColor: checked ? '#0B1F1B' : '#F2ECDD' }}
      />
    </button>
  );
}

export default function SettingsPage() {
  const { updateUser } = useAuth();
  const [tab, setTab] = useState('profile');
  const [saved, setSaved] = useState(false);
  const [notifs, setNotifs] = useState({
    statements: true,
    rebalance: true,
    news: false,
    marketing: false,
  });
  const [twoFactor, setTwoFactor] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  useEffect(() => {
    async function loadUser() {
      try {
        const response = await fetch('/api/auth/me');
        if (response.ok) {
          const data = await response.json();
          setUser(data.user);
        }
      } catch {
        // ignore
      } finally {
        setIsLoading(false);
      }
    }
    loadUser();
  }, []);

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError(null);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to upload image');
      }
      setUser(data.user);
      updateUser(data.user);
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'Failed to upload image');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  async function handlePasswordChange(e: React.FormEvent) {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(false);

    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }

    setChangingPassword(true);
    try {
      const response = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to update password');
      }

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordSuccess(true);
    } catch (error) {
      setPasswordError(error instanceof Error ? error.message : 'Failed to update password');
    } finally {
      setChangingPassword(false);
    }
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 2200);
  }

  return (
    <DashboardShell
      title="Settings"
      subtitle="Manage your profile, security, and preferences."
    >
      <div className="grid gap-6 md:grid-cols-[200px_1fr]">
        <nav className="flex gap-2 overflow-x-auto md:flex-col md:overflow-visible">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${
                tab === t.id
                  ? 'bg-emerald-deep/50 text-parchment'
                  : 'text-mist hover:bg-ink-2 hover:text-parchment'
              }`}
            >
              <t.icon size={16} />
              {t.label}
            </button>
          ))}
        </nav>

        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="card-grain rounded-2xl border border-brass/15 bg-ink-2 p-7"
        >
          {tab === 'profile' && (
            <form onSubmit={handleSave} className="space-y-5">
              <div>
                <h2 className="font-display text-xl text-parchment">
                  Profile
                </h2>
                <p className="mt-1 text-sm text-mist">
                  This is how we&rsquo;ll address you across statements and
                  correspondence.
                </p>
              </div>

              <div className="flex items-center gap-4">
                {user?.image ? (
                  <img
                    src={user.image}
                    alt={user.name || 'User'}
                    className="h-16 w-16 rounded-full object-cover"
                  />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-emerald-light to-brass font-mono text-lg font-medium text-ink">
                    {user?.name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || 'M'}
                  </div>
                )}
                <div>
                  <label className="cursor-pointer rounded-full border border-brass/25 px-4 py-2 text-xs text-parchment hover:border-brass inline-flex items-center gap-2">
                    {uploading ? 'Uploading...' : (
                      <>
                        <Camera size={14} />
                        Change photo
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={handleImageUpload}
                      disabled={uploading}
                      className="hidden"
                    />
                  </label>
                  <p className="mt-2 text-xs text-mist">JPEG, PNG, WebP, or GIF · max 5 MB</p>
                </div>
              </div>
              {uploadError && (
                <p className="text-sm text-loss" role="alert">{uploadError}</p>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs uppercase tracking-wide text-mist">
                    First name
                  </label>
                  <input
                    defaultValue={user?.name?.split(' ')[0] || ''}
                    className="w-full rounded-lg border border-brass/20 bg-ink px-3.5 py-2.5 text-sm text-parchment outline-none focus:border-brass"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs uppercase tracking-wide text-mist">
                    Last name
                  </label>
                  <input
                    defaultValue={user?.name?.split(' ').slice(1).join(' ') || ''}
                    className="w-full rounded-lg border border-brass/20 bg-ink px-3.5 py-2.5 text-sm text-parchment outline-none focus:border-brass"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs uppercase tracking-wide text-mist">
                  Email
                </label>
                <input
                  defaultValue={user?.email || ''}
                  readOnly
                  className="w-full rounded-lg border border-brass/20 bg-ink px-3.5 py-2.5 text-sm text-mist outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs uppercase tracking-wide text-mist">
                  Time horizon
                </label>
                <select className="w-full rounded-lg border border-brass/20 bg-ink px-3.5 py-2.5 text-sm text-parchment outline-none focus:border-brass">
                  <option>5–10 years</option>
                  <option>10–20 years</option>
                  <option>20+ years</option>
                </select>
              </div>

              <button
                type="submit"
                className="flex items-center gap-2 rounded-full bg-brass px-6 py-3 text-sm font-medium text-ink hover:bg-brass-bright"
              >
                {saved ? (
                  <>
                    <Check size={15} /> Saved
                  </>
                ) : (
                  'Save changes'
                )}
              </button>
            </form>
          )}

          {tab === 'security' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-xl text-parchment">
                  Security
                </h2>
                <p className="mt-1 text-sm text-mist">
                  Keep your account protected.
                </p>
              </div>

              <div className="flex items-center justify-between border-b border-brass/10 pb-5">
                <div>
                  <p className="text-sm text-parchment">
                    Two-factor authentication
                  </p>
                  <p className="mt-0.5 text-xs text-mist">
                    Require a code from your authenticator app at sign in
                  </p>
                </div>
                <Toggle
                  checked={twoFactor}
                  onChange={() => setTwoFactor(!twoFactor)}
                />
              </div>

              <div>
                <p className="mb-3 text-sm text-parchment">Change password</p>
                <form onSubmit={handlePasswordChange}>
                  <div className="grid gap-3">
                    <input
                      type="password"
                      placeholder="Current password"
                      autoComplete="current-password"
                      required
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="w-full rounded-lg border border-brass/20 bg-ink px-3.5 py-2.5 text-sm text-parchment outline-none placeholder:text-mist/50 focus:border-brass"
                    />
                    <input
                      type="password"
                      placeholder="New password"
                      autoComplete="new-password"
                      required
                      minLength={8}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full rounded-lg border border-brass/20 bg-ink px-3.5 py-2.5 text-sm text-parchment outline-none placeholder:text-mist/50 focus:border-brass"
                    />
                    <input
                      type="password"
                      placeholder="Confirm new password"
                      autoComplete="new-password"
                      required
                      minLength={8}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full rounded-lg border border-brass/20 bg-ink px-3.5 py-2.5 text-sm text-parchment outline-none placeholder:text-mist/50 focus:border-brass"
                    />
                  </div>
                  {passwordError && (
                    <p className="mt-3 text-sm text-loss" role="alert">{passwordError}</p>
                  )}
                  {passwordSuccess && (
                    <p className="mt-3 text-sm text-gain" role="status">Password updated successfully.</p>
                  )}
                  <button
                    type="submit"
                    disabled={changingPassword}
                    className="mt-4 rounded-full border border-brass/30 px-5 py-2.5 text-sm text-parchment hover:border-brass disabled:opacity-50"
                  >
                    {changingPassword ? 'Updating...' : 'Update password'}
                  </button>
                </form>
              </div>

              <div className="rounded-xl border border-loss/30 bg-loss/5 p-5">
                <p className="text-sm text-loss">Danger zone</p>
                <p className="mt-1 text-xs text-mist">
                  Closing your account liquidates all holdings and cannot be
                  undone.
                </p>
                <button className="mt-3 rounded-full border border-loss/40 px-4 py-2 text-xs text-loss hover:bg-loss/10">
                  Close account
                </button>
              </div>
            </div>
          )}

          {tab === 'notifications' && (
            <div className="space-y-1">
              <div className="mb-5">
                <h2 className="font-display text-xl text-parchment">
                  Notifications
                </h2>
                <p className="mt-1 text-sm text-mist">
                  Choose what we send, and how often.
                </p>
              </div>
              {[
                {
                  key: 'statements' as const,
                  label: 'Monthly statements',
                  desc: 'A summary of activity and performance',
                },
                {
                  key: 'rebalance' as const,
                  label: 'Rebalance alerts',
                  desc: 'When your portfolio is adjusted',
                },
                {
                  key: 'news' as const,
                  label: 'Market commentary',
                  desc: 'Occasional notes from our investment team',
                },
                {
                  key: 'marketing' as const,
                  label: 'Product updates',
                  desc: 'New features and offerings',
                },
              ].map((n) => (
                <div
                  key={n.key}
                  className="flex items-center justify-between border-b border-brass/10 py-4 last:border-0"
                >
                  <div>
                    <p className="text-sm text-parchment">{n.label}</p>
                    <p className="mt-0.5 text-xs text-mist">{n.desc}</p>
                  </div>
                  <Toggle
                    checked={notifs[n.key]}
                    onChange={() =>
                      setNotifs((s) => ({ ...s, [n.key]: !s[n.key] }))
                    }
                  />
                </div>
              ))}
            </div>
          )}

          {tab === 'billing' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-xl text-parchment">
                  Billing
                </h2>
                <p className="mt-1 text-sm text-mist">
                  Your current plan and payment method.
                </p>
              </div>

              <div className="rounded-xl border border-brass/20 bg-ink p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-display text-lg text-parchment">
                      Grove
                    </p>
                    <p className="text-xs text-mist">0.45% annually, billed quarterly</p>
                  </div>
                  <span className="rounded-full bg-brass/15 px-3 py-1 text-xs text-brass">
                    Active
                  </span>
                </div>
              </div>

              <div>
                <p className="mb-3 text-sm text-parchment">Payment method</p>
                <div className="flex items-center justify-between rounded-lg border border-brass/20 bg-ink px-4 py-3">
                  <span className="text-sm text-mist">
                    Visa ending in 4482
                  </span>
                  <button className="text-xs text-brass hover:text-brass-bright">
                    Replace
                  </button>
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </DashboardShell>
  );
}
