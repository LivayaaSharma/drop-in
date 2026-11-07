// import { useState } from 'react';
// import { Link } from 'react-router-dom';

// export default function LoginPage() {
//   const [email, setEmail] = useState('');
//   const [password, setPassword] = useState('');
//   const [showPassword, setShowPassword] = useState(false);
//   const [message, setMessage] = useState('');

//   function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
//     event.preventDefault();

//     if (!email || !password) {
//       setMessage('Please fill in all fields.');
//       return;
//     }

//     setMessage('Login form submitted! (we need to connect this to the supabase)');
//   }

//   return (
//     <main className="flex min-h-screen items-center justify-center px-4 py-12">
//       <div className="w-full max-w-md rounded-2xl border bg-card p-8">

//         <div className="mb-8 text-center">
//           <h1 className="font-display text-4xl">
//             Drop-in
//           </h1>
//           <p className="mt-3 text-sm">
//             Welcome back! Sign in to continue.
//           </p>
//         </div>

//         <form onSubmit={handleSubmit} className="space-y-5">

//           <div>
//             <label htmlFor="email" className="mb-2 text-sm font-medium">
//               University Email
//             </label>

//             <input
//               id="email"
//               type="email"
//               value={email}
//               onChange={(e) => setEmail(e.target.value)}
//               placeholder="netid@university.edu"
//               className="w-full rounded-control border border-black/15 bg-field px-4 py-3  outline-none focus:border-olive"
//               required
//             />
//           </div>

//           <div>
//             <label htmlFor="password" className="mb-2 text-sm font-medium">
//               Password
//             </label>

//             <div className="flex rounded-control border border-olive">
//               <input
//                 id="password"
//                 type={showPassword ? 'text' : 'password'}
//                 value={password}
//                 onChange={(e) => setPassword(e.target.value)}
//                 placeholder="Enter your password"
//                 className="min-w-0 flex-1 bg-transparent px-4 py-3 outline-none"
//                 required
//               />

//               <button
//                 type="button"
//                 onClick={() => setShowPassword(!showPassword)}
//                 className="px-4 text-sm text-ink/60"
//               >
//                 {showPassword ? 'Hide' : 'Show'}
//               </button>
//             </div>
//           </div>

//           {message && (<p role="status" className="rounded-control bg-field p-3 text-sm text-ink">{message}</p>)}

//           <button
//             type="submit"
//             className="w-full rounded-control bg-olive px-5 py-3 font-medium text-cream hover:opacity-90"
//           >
//             Log In
//           </button>

//         </form>

//         <p className="mt-8 text-center text-sm">
//           Don't have an account?{' '}
//           <Link to="/signup" className="font-semibold text-olive underline">
//             Sign up
//           </Link>
//         </p>

//       </div>
//     </main>
//   );
// }



import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';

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

    if (!email || !password) {
      setMessage('Please fill in all fields.');
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.auth.signInWithPassword({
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

      navigate('/dashboard');
    } catch {
      setMessage('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border bg-card p-8">

        <div className="mb-8 text-center">
          <h1 className="font-display text-4xl">
            Drop-in
          </h1>
          <p className="mt-3 text-sm">
            Welcome back! Sign in to continue.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">

          <div>
            <label htmlFor="email" className="mb-2 text-sm font-medium">
              University Email
            </label>

            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="netid@university.edu"
              className="w-full rounded-control border border-black/15 bg-field px-4 py-3 outline-none focus:border-olive"
              required
            />
          </div>

          <div>
            <label htmlFor="password" className="mb-2 text-sm font-medium">
              Password
            </label>

            <div className="flex rounded-control border border-olive">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="min-w-0 flex-1 bg-transparent px-4 py-3 outline-none"
                required
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="px-4 text-sm text-ink/60"
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          {message && (
            <p role="alert" className="rounded-control bg-field p-3 text-sm text-ink">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-control bg-olive px-5 py-3 font-medium text-cream hover:opacity-90 disabled:opacity-50"
          >
            {loading ? 'Logging in...' : 'Log In'}
          </button>

        </form>

        <p className="mt-8 text-center text-sm">
          Don't have an account?{' '}
          <Link to="/signup" className="font-semibold text-olive underline">
            Sign up
          </Link>
        </p>

      </div>
    </main>
  );
}
