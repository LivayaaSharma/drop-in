
import { useState } from 'react';
import { Link } from 'react-router-dom';

export default function SignupPage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState('');

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (password !== confirmPassword) {
      setMessage('Passwords do not match.');
      return;
    }

    if (password.length < 6) {
      setMessage('Password must be at least 6 characters.');
      return;
    }

    setMessage('Signup form submitted! (we need to reactivate the supabase).');
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-page px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-black/10 bg-card p-8 shadow-sm">

        <div className="mb-8 text-center">
          <h1 className="font-display text-4xl">
            Drop-in
          </h1>

          <p className="mt-3 text-sm">
            Create an account to join your campus office hours.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">

          <div>
            <label htmlFor="fullName" className="mb-2 block text-sm font-medium ">
              Full Name
            </label>

            <input
              id="fullName"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your full name"
              className="w-full rounded-control border border-black bg-field px-4 py-3 border-olive"
              required
            />
          </div>

          <div>
            <label htmlFor="email" className="mb-2 block text-sm font-medium">
              University Email
            </label>

            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@university.edu"
              className="w-full rounded-control border border-black bg-field px-4 py-3 border-olive"
              required
            />
          </div>

          <div>
            <label htmlFor="password" className="mb-2 block text-sm font-medium">
              Password
            </label>

            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full rounded-control border border-black bg-field px-4 py-3 border-olive"
              minLength={6}
              required
            />
          </div>

          <div>
            <label htmlFor="confirmPassword" className="mb-2 block text-sm font-medium">
              Confirm Password
            </label>

            <input
              id="confirmPassword"
              type={showPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter your password"
              className="w-full rounded-control border border-black bg-field px-4 py-3 border-olive"
              required
            />
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={showPassword}
              onChange={(e) => setShowPassword(e.target.checked)}
              className="accent-olive"
            />
            Show passwords
          </label>

          {message && (
            <p role="status" className="rounded-control bg-field p-3 text-sm">
              {message}
            </p>
          )}

          <button
            type="submit"
            className="w-full rounded-control bg-olive px-5 py-3 font-medium text-cream hover:opacity-90"
          >
            Create Account
          </button>

        </form>

        <p className="mt-8 text-center text-sm">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-olive underline">
            Log in
          </Link>
        </p>

      </div>
    </main>
  );
}
