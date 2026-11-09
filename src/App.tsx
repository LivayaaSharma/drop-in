import { Routes, Route, Navigate, Link } from 'react-router-dom';

import TutorQueuePage from './features/queue-tutor/TutorQueuePage';
import LoginPage from './features/auth/LoginPage';
import SignupPage from './features/auth/SignupPage';
import SessionList from './features/queue-student/SessionList'; //TEMP (Liv)
import JoinQueueForm from './features/queue-student/JoinQueueForm'; //TEMP (Liv)

function DashboardPage() {
  return (
    <div className="min-h-screen bg-page p-8">
      <h1 className="font-display text-4xl">
        Drop-in
      </h1>

      <p className="mt-3/70">
        Welcome to your Drop-in dashboard!
      </p>

      <div className="mt-8 flex flex-wrap gap-4">
        <Link
          to="/tutor"
          className="rounded-control bg-olive px-5 py-3 text-cream hover:opacity-90"
        >
          View Tutor Queue
        </Link>

        <Link
          to="/login"
          className="rounded-control border border-olive px-5 py-3 hover:bg-field"
        >
          Login Page
        </Link>

        <Link
          to="/signup"
          className="rounded-control border border-olive px-5 py-3 hover:bg-field"
        >
          Signup Page
        </Link>
      </div>
    </div>
  );
}

function TutorPage() {
  return (
    <div className="min-h-screen bg-page p-8">
      <Link
        to="/dashboard"
        className="mb-6 rounded-control bg-olive px-5 py-3 text-cream hover:opacity-90"
      >
        Back to Dashboard
      </Link>

      <TutorQueuePage />
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />

      <Route path="/login" element={<LoginPage />} />

      <Route path="/signup" element={<SignupPage />} />

      <Route path="/dashboard" element={<DashboardPage />} />

      <Route path="/tutor" element={<TutorPage />} />

      <Route path="/sessions" element={<SessionList />} />    {/* TEMP (Liv) */}

      <Route path="/join" element={<JoinQueueForm />} />    {/* TEMP (Liv) */}

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
