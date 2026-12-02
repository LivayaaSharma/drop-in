import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import type { OfficeHour } from '../schedule/types';
import type { QueueEntry } from './types';
import * as queueService from './supabaseQueueService';
import WaitingView from './WaitingView';

// Mock the data layer so these tests never touch Supabase. We mock the client
// too, so auto-mocking the service doesn't try to read env vars.
vi.mock('../../lib/supabase', () => ({ supabase: {} }));
vi.mock('./supabaseQueueService');
vi.mock('../../context/useAuth', () => ({
  useAuth: () => ({ user: { id: 'stu-1' } }),
}));

function makeEntry(over: Partial<QueueEntry>): QueueEntry {
  return {
    id: 'x',
    office_hours_id: 'oh-1',
    student_id: 'stu-x',
    topic: 'Homework',
    question: 'q',
    status: 'waiting',
    joined_at: '2026-10-30T14:00:00Z',
    helped_at: null,
    finished_at: null,
    group_id: null,
    ...over,
  };
}

// The current student is 2nd of two waiting in oh-1.
const myEntry = makeEntry({
  id: 'me',
  student_id: 'stu-1',
  topic: 'useEffect cleanup',
  question: 'My listener fires twice',
  joined_at: '2026-10-30T14:08:00Z',
});
const aheadEntry = makeEntry({ id: 'ahead', joined_at: '2026-10-30T14:05:00Z' });

const session: OfficeHour = {
  id: 'oh-1',
  host_id: 'tutor-1',
  course: 'CS180',
  topic: null,
  location: 'WCH 110',
  starts_at: '2026-10-30T14:00:00Z',
  ends_at: '2026-10-30T16:00:00Z',
  status: 'open',
};

function renderView() {
  return render(
    <MemoryRouter>
      <WaitingView />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(queueService.fetchMyActiveEntry).mockResolvedValue(myEntry);
  vi.mocked(queueService.fetchSession).mockResolvedValue(session);
  vi.mocked(queueService.watchSessionEntries).mockImplementation(
    (_officeHoursId, onChange) => {
      onChange([aheadEntry, myEntry]);
      return () => {};
    },
  );
  vi.mocked(queueService.watchSessionRow).mockImplementation(
    (_officeHoursId, onChange) => {
      onChange(session);
      return () => {};
    },
  );
  vi.mocked(queueService.editQuestion).mockResolvedValue(true);
  vi.mocked(queueService.leaveQueue).mockResolvedValue(true);
});

describe('WaitingView', () => {
  it('shows my position and who is ahead', async () => {
    renderView();
    expect(await screen.findByText('#2')).toBeInTheDocument();
    expect(screen.getByText('1 person ahead of you')).toBeInTheDocument();
  });

  it('shows my topic and question', async () => {
    renderView();
    expect(await screen.findByText('useEffect cleanup')).toBeInTheDocument();
    expect(screen.getByText(/listener fires twice/i)).toBeInTheDocument();
  });

  it('offers Edit and Leave while waiting', async () => {
    renderView();
    expect(
      await screen.findByRole('button', { name: 'Edit question' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Leave line' })).toBeInTheDocument();
  });

  it('calls leaveQueue when Leave is clicked', async () => {
    const user = userEvent.setup();
    renderView();

    await user.click(await screen.findByRole('button', { name: 'Leave line' }));
    expect(queueService.leaveQueue).toHaveBeenCalledWith('me');
  });

  it('shows the canceled screen when the session is canceled', async () => {
    const canceled = { ...session, status: 'canceled' as const };
    vi.mocked(queueService.fetchSession).mockResolvedValue(canceled);
    vi.mocked(queueService.watchSessionRow).mockImplementation(
      (_officeHoursId, onChange) => {
        onChange(canceled);
        return () => {};
      },
    );

    renderView();
    expect(
      await screen.findByText('This session was canceled.'),
    ).toBeInTheDocument();
  });
});
