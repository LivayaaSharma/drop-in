import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import Button from '../../components/ui/Button';
import AuthBrand from './AuthBrand';

export default function SignupPage() {
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [role, setRole] = useState<'student' | 'tutor'>('student');

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setMessage('');

    // Validate that all fields are filled in
    if (!fullName.trim() || !email.trim() || !password || !confirmPassword) {
      setMessage('Please fill in all fields.');
      return;
    }

    // Validate passwords
    if (password !== confirmPassword) {
      setMessage('Passwords do not match.');
      return;
    }

    if (password.length < 6) {
      setMessage('Password must be at least 6 characters.');
      return;
    }

    // Validate name
    if (!fullName.trim()) {
      setMessage('Please enter your full name.');
      return;
    }

    setLoading(true);

    try {
      // Create a new Supabase authentication account
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password: password,
        options: {
          data: {
            full_name: fullName.trim(),
            role: role,
          },
        },
      });

      if (error) {
        setMessage(error.message);
        return;
      }

      // if email confirmation is still required
      if (data.user && !data.session) {
        setMessage(
          'Account created, but email confirmation is still required. Please check your Supabase email settings.'
        );
      }
      // Account created and user is automatically signed in
      else if (data.user && data.session) {
        setMessage('Account created successfully! Redirecting...');

        // Give the AuthProvider a moment to process the new session
        setTimeout(() => {
          navigate('/dashboard');
        }, 500);
      } else {
        setMessage('Something went wrong. Please try again.');
      }
    } catch (error) {
      console.error('Signup error:', error);
      setMessage('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-page px-4 py-12">
      <div className="w-full max-w-md rounded-card border border-line bg-card p-8 shadow-sm">
        <AuthBrand subtitle="Create an account with your university email." />

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="fullName"
              className="mb-2 block text-sm font-medium text-ink"
            >
              Full name
            </label>

            <input
              id="fullName"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your full name"
              className="w-full rounded-control border border-line-strong bg-field px-4 py-3 text-ink outline-none transition-colors focus:border-olive"
              required
            />
          </div>

          <div>
            <label
              htmlFor="email"
              className="mb-2 block text-sm font-medium text-ink"
            >
              University email
            </label>

            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@university.edu"
              className="w-full rounded-control border border-line-strong bg-field px-4 py-3 text-ink outline-none transition-colors focus:border-olive"
              required
            />
          </div>

          <div>
            <label
              htmlFor="role"
              className="mb-2 block text-sm font-medium text-ink"
            >
              I am signing up as
            </label>

            <select
              id="role"
              value={role}
              onChange={(e) => setRole(e.target.value as 'student' | 'tutor')}
              className="w-full rounded-control border border-line-strong bg-field px-4 py-3 text-ink outline-none focus:border-olive"
            >
              <option value="student">Student</option>
              <option value="tutor">Tutor</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-2 block text-sm font-medium text-ink"
            >
              Password
            </label>

            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full rounded-control border border-line-strong bg-field px-4 py-3 text-ink outline-none transition-colors focus:border-olive"
              minLength={6}
              required
            />
          </div>

          <div>
            <label
              htmlFor="confirmPassword"
              className="mb-2 block text-sm font-medium text-ink"
            >
              Confirm password
            </label>

            <input
              id="confirmPassword"
              type={showPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter your password"
              className="w-full rounded-control border border-line-strong bg-field px-4 py-3 text-ink outline-none transition-colors focus:border-olive"
              required
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-ink-muted">
            <input
              type="checkbox"
              checked={showPassword}
              onChange={(e) => setShowPassword(e.target.checked)}
              className="accent-olive"
            />
            Show passwords
          </label>

          {message && (
            <p
              role="status"
              className="rounded-control bg-pending-bg p-3 text-sm text-pending-fg"
            >
              {message}
            </p>
          )}

          <Button type="submit" full disabled={loading}>
            {loading ? 'Creating account...' : 'Create account'}
          </Button>
        </form>

        <p className="mt-8 text-center text-sm text-ink-muted">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-semibold text-olive hover:text-olive-dark"
          >
            Log in
          </Link>
        </p>
      </div>
    </main>
  );
}
