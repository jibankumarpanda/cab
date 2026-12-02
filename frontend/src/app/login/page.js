'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(identifier, password);
      router.push(user.role === 'ADMIN' ? '/admin' : '/ride');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const quickFill = (email, pass) => {
    setIdentifier(email);
    setPassword(pass);
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-6 py-12 bg-white">
      <div className="w-full max-w-md space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">What&apos;s your email or phone?</h1>
          <p className="text-sm text-uber-gray600 mt-1">Sign in to book rides and view your trips.</p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-uber-red text-sm rounded-lg px-4 py-3">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-uber-gray600 mb-1.5">
              Email or Phone Number
            </label>
            <input
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="name@example.com or 9000000002"
              className="uber-input"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-uber-gray600 mb-1.5">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="uber-input"
            />
          </div>

          <button type="submit" disabled={submitting} className="uber-btn-primary w-full">
            {submitting ? 'Signing in...' : 'Continue'}
          </button>
        </form>

        <div className="pt-2 border-t border-gray-200 space-y-3">
          <p className="text-xs text-uber-gray500 font-medium">Demo accounts (seeded automatically):</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => quickFill('rider@uberclone.com', 'rider123')}
              className="text-xs bg-uber-gray100 hover:bg-uber-gray200 rounded-lg py-2 px-3 font-medium text-left"
            >
              Rider Demo
              <span className="block text-[10px] text-uber-gray500">rider@uberclone.com</span>
            </button>
            <button
              type="button"
              onClick={() => quickFill('admin@uberclone.com', 'admin123')}
              className="text-xs bg-uber-gray100 hover:bg-uber-gray200 rounded-lg py-2 px-3 font-medium text-left"
            >
              Admin Demo
              <span className="block text-[10px] text-uber-gray500">admin@uberclone.com</span>
            </button>
          </div>
        </div>

        <p className="text-sm text-center text-uber-gray600">
          New to CAB?{' '}
          <Link href="/signup" className="text-black font-semibold underline underline-offset-4">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
