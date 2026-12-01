
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import Button from '../../components/ui/Button';
import AuthBrand from './AuthBrand';

export default function LoginPage() {
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setMessage('');

    if (!email.trim() || !password) {
      setMessage('Please fill in all fields.');
      return;
    }

    setLoading(true);

    try {
      // Log in using Supabase email and password authentication.
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: password,
      });

      if (error) {
        if (error.message === 'Invalid login credentials') {
          setMessage('Incorrect email or password.');
        } else {
          setMessage(error.message);
        }
        return;
      }

      // Get the user's role from their profiles database row.
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', data.user.id)
        .single();

      if (profileError || !profile) {
        setMessage('Could not find your profile. Please try again.');
        await supabase.auth.signOut();
        return;
      }

      // Send the user to the correct page based on their role.
      if (profile.role === 'tutor') {
        navigate('/tutor');
      } else if (profile.role === 'student') {
        navigate('/dashboard');
      } else {
        setMessage('Your account has an invalid role.');
        await supabase.auth.signOut();
      }
    } catch (error) {
      console.error('Login error:', error);
      setMessage('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-page px-4 py-12">
      <div className="w-full max-w-md rounded-card border border-line bg-card p-8 shadow-sm">
        <AuthBrand subtitle="Sign in with your university email." />

        <form onSubmit={handleSubmit} className="space-y-5">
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
              placeholder="netid@university.edu"
              className="w-full rounded-control border border-line-strong bg-field px-4 py-3 text-ink outline-none transition-colors focus:border-olive"
              required
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-2 block text-sm font-medium text-ink"
            >
              Password
            </label>

            <div className="flex items-stretch rounded-control border border-line-strong bg-field transition-colors focus-within:border-olive">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="min-w-0 flex-1 bg-transparent px-4 py-3 text-ink outline-none"
                required
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="px-4 text-sm font-medium text-ink-muted transition-colors hover:text-ink"
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          {message && (
            <p
              role="alert"
              className="rounded-control border border-danger-border bg-problem-bg p-3 text-sm text-problem-fg"
            >
              {message}
            </p>
          )}

          <Button type="submit" full disabled={loading}>
            {loading ? 'Signing in…' : 'Log in'}
          </Button>
        </form>

        <p className="mt-8 text-center text-sm text-ink-muted">
          Don't have an account?{' '}
          <Link
            to="/signup"
            className="font-semibold text-olive hover:text-olive-dark"
          >
            Sign up
          </Link>
        </p>
      </div>
    </main>
  );
}
