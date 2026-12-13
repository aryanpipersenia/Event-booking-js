import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../lib/format';
import { fieldClass, primaryButtonClass } from '../lib/styles';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!email.trim() || !password) {
      setError('Email and password are required');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await login(email.trim(), password);
      navigate('/', { replace: true });
    } catch (submitError) {
      setError(getErrorMessage(submitError, 'Unable to sign in'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mx-auto max-w-md">
      <h1 className="font-serif text-4xl text-[#1f1a14]">Welcome back</h1>
      <p className="mt-2 text-sm text-stone-600">Sign in to browse events and manage your tickets.</p>
      <form onSubmit={handleSubmit} className="mt-6 space-y-4 rounded-3xl border border-[#e4dccf] bg-white p-6 shadow-sm" noValidate>
        <label className="block text-sm font-medium text-stone-700">
          Email
          <input
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className={`${fieldClass} mt-1`}
          />
        </label>
        <label className="block text-sm font-medium text-stone-700">
          Password
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className={`${fieldClass} mt-1`}
          />
        </label>
        {error && (
          <p role="alert" className="rounded-xl bg-[#fdecec] px-3 py-2 text-sm text-[#8d2f2f]">
            {error}
          </p>
        )}
        <button type="submit" className={`${primaryButtonClass} w-full`} disabled={submitting}>
          {submitting ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
      <p className="mt-4 text-sm text-stone-600">
        New here?{' '}
        <Link to="/register" className="font-semibold text-[#1e4d3a] underline">
          Register
        </Link>
      </p>
      <aside className="mt-6 rounded-2xl bg-[#f7e7c8] px-4 py-3 text-sm text-[#5c4316]">
        <p className="font-semibold">Demo accounts</p>
        <p>Admin: admin@eventbook.local / Admin@12345</p>
        <p>Attendee: user@eventbook.local / User@12345</p>
      </aside>
    </section>
  );
}
