import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../lib/format';
import { fieldClass, primaryButtonClass } from '../lib/styles';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (name.trim().length < 2) {
      setError('Name must be at least 2 characters');
      return;
    }
    if (!email.includes('@')) {
      setError('Enter a valid email address');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await register(name.trim(), email.trim(), password);
      navigate('/', { replace: true });
    } catch (submitError) {
      setError(getErrorMessage(submitError, 'Unable to create account'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mx-auto max-w-md">
      <h1 className="font-serif text-4xl text-[#1f1a14]">Create your account</h1>
      <p className="mt-2 text-sm text-stone-600">
        Registration creates a standard attendee account. Admin access is seeded separately.
      </p>
      <form onSubmit={handleSubmit} className="mt-6 space-y-4 rounded-3xl border border-[#e4dccf] bg-white p-6 shadow-sm" noValidate>
        <label className="block text-sm font-medium text-stone-700">
          Full name
          <input
            type="text"
            autoComplete="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            className={`${fieldClass} mt-1`}
          />
        </label>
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
            autoComplete="new-password"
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
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>
      <p className="mt-4 text-sm text-stone-600">
        Already registered?{' '}
        <Link to="/login" className="font-semibold text-[#1e4d3a] underline">
          Sign in
        </Link>
      </p>
    </section>
  );
}
