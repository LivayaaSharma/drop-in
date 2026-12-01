import { Link } from 'react-router-dom';
import type { OfficeHour } from '../schedule/types';
import { mockSessions, mockQueueEntries } from './mockData';
import PageHeader from '../../components/ui/PageHeader';
import EmptyState from '../../components/ui/EmptyState';
import SessionCard from './SessionCard';

function waitingCount(sessionId: string): number {
  return mockQueueEntries.filter(
    (entry) => entry.office_hours_id === sessionId && entry.status === 'waiting',
  ).length;
}

export default function SessionList() {
  const openSessions: OfficeHour[] = mockSessions.filter(
    (session) => session.status === 'open',
  );

  return (
    <div className="space-y-8">
      <PageHeader
        title="Open sessions"
        subtitle="Pick a session to join its queue."
      />

      {openSessions.length === 0 ? (
        <EmptyState
          title="None open right now"
          message="Open sessions will appear here when a tutor starts office hours."
        />
      ) : (
        <div className="stagger grid gap-4 lg:grid-cols-2">
          {openSessions.map((session) => (
            <SessionCard
              key={session.id}
              session={session}
              inLine={waitingCount(session.id)}
              action={
                <Link
                  to="/join"
                  className="rounded-control bg-olive px-5 py-2.5 text-[15px] font-medium text-cream transition-colors hover:bg-olive-dark"
                >
                  Join line
                </Link>
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
