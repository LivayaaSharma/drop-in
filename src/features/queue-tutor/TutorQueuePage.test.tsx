import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import TutorQueuePage from './TutorQueuePage';
import * as service from './queueService';
import type { TutorQueueEntry } from './types';

const mock = vi.hoisted(() => ({
  profile: { id: 'host-1', role: 'staff' } as { id: string; role: string },
  from: vi.fn(),
  channel: vi.fn(),
  removeChannel: vi.fn(),
  realtimeCallback: undefined as undefined | (() => void),
}));

vi.mock('../../context/useAuth', () => ({ useAuth: () => ({ profile: mock.profile }) }));
vi.mock('../../lib/supabase', () => ({
  supabase: {
    from: mock.from,
    channel: mock.channel,
    removeChannel: mock.removeChannel,
  },
}));
vi.mock('./queueService');

const officeHour = {
  id: 'session-1', host_id: 'host-1', course: 'CS180',
  topic: 'Software testing', location: 'WCH 110', status: 'open',
};

const entries: TutorQueueEntry[] = [
  { id: 'late', studentName: 'Late Student', topic: 'Testing', question: 'Late question', joinedAt: '2026-12-01T11:00:00Z', status: 'waiting', groupId: null },
  { id: 'first', studentName: 'First Student', topic: 'Testing', question: 'First question', joinedAt: '2026-12-01T10:00:00Z', status: 'waiting', groupId: null },
  { id: 'helping', studentName: 'Helping Student', topic: 'Lab', question: 'Help question', joinedAt: '2026-12-01T09:00:00Z', status: 'helping', groupId: null },
];

function dbQuery(result: unknown) {
  const query = { select: vi.fn(), eq: vi.fn(), maybeSingle: vi.fn() };
  query.select.mockReturnValue(query);
  query.eq.mockReturnValue(query);
  query.maybeSingle.mockResolvedValue(result);
  return query;
}

function renderPage(url = '/tutor?officeHoursId=session-1') {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes><Route path="/tutor" element={<TutorQueuePage />} /></Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mock.profile = { id: 'host-1', role: 'staff' };
  mock.realtimeCallback = undefined;
  mock.from.mockImplementation((table: string) => {
    if (table === 'office_hours') return dbQuery({ data: officeHour, error: null });
    if (table === 'profiles') return dbQuery({ data: { full_name: 'Professor Host' }, error: null });
    throw new Error(`Unexpected table: ${table}`);
  });
  mock.channel.mockImplementation(() => {
    const channel = {
      on: vi.fn(),
      subscribe: vi.fn(),
    };
    channel.on.mockImplementation((_type: string, _filter: unknown, callback: () => void) => {
      mock.realtimeCallback = callback;
      return channel;
    });
    channel.subscribe.mockReturnValue(channel);
    return channel;
  });
  mock.removeChannel.mockResolvedValue('ok');
  vi.mocked(service.fetchTutorQueue).mockResolvedValue(entries);
  vi.mocked(service.updateTutorQueueStatus).mockResolvedValue(true);
  vi.mocked(service.groupTutorStudents).mockResolvedValue('new-group');
});

describe('TutorQueuePage', () => {
  it('shows a schedule link when no session ID is supplied', () => {
    renderPage('/tutor');
    expect(screen.getByText(/Select an open session from the weekly schedule/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to weekly schedule' })).toHaveAttribute('href', '/schedule');
    expect(service.fetchTutorQueue).not.toHaveBeenCalled();
  });

  it('shows real session details, and separates helping students from sorted waiting students', async () => {
    renderPage();
    expect(await screen.findByText('Professor Host', { exact: false })).toBeInTheDocument();
    expect(screen.getByText('CS180')).toBeInTheDocument();
    expect(screen.getByText('Software testing')).toBeInTheDocument();
    expect(await screen.findByText('Waiting (2)')).toBeInTheDocument();
    expect(screen.getByText('Currently helping (1)')).toBeInTheDocument();
    const waiting = screen.getByText('Waiting (2)').closest('section');
    expect(waiting).not.toBeNull();
    const headings = within(waiting!).getAllByRole('heading', { level: 3 });
    expect(headings.map((heading) => heading.textContent)).toEqual(['First Student', 'Late Student']);
    expect(service.fetchTutorQueue).toHaveBeenCalledWith('session-1');
  });

  it('prevents a student from seeing queue data or management actions', async () => {
    mock.profile = { id: 'student-1', role: 'student' };
    renderPage();
    expect(await screen.findByText('Access denied')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to dashboard' })).toHaveAttribute('href', '/dashboard');
    expect(screen.queryByText('First Student')).not.toBeInTheDocument();
    expect(service.fetchTutorQueue).not.toHaveBeenCalled();
  });

  it('blocks staff members who do not host this session', async () => {
    mock.profile = { id: 'different-staff', role: 'staff' };
    renderPage();
    expect(await screen.findByText('Access denied')).toBeInTheDocument();
    expect(service.fetchTutorQueue).not.toHaveBeenCalled();
  });

  it('saves the Helping transition and reloads the queue', async () => {
    const user = userEvent.setup();
    renderPage();
    const student = (await screen.findByText('First Student')).closest('article');
    expect(student).not.toBeNull();
    await user.click(within(student!).getByRole('button', { name: 'Helping' }));
    await waitFor(() => {
      expect(service.updateTutorQueueStatus).toHaveBeenCalledWith('first', 'waiting', 'helping');
    });
    await waitFor(() => expect(service.fetchTutorQueue).toHaveBeenCalledTimes(2));
  });

  it('saves the Done transition for an already-helping student', async () => {
    const user = userEvent.setup();
    renderPage();
    const student = (await screen.findByText('Helping Student')).closest('article');
    await user.click(within(student!).getByRole('button', { name: 'Done' }));
    expect(service.updateTutorQueueStatus).toHaveBeenCalledWith('helping', 'helping', 'done');
  });

  it('groups two selected ungrouped waiting students', async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText('Waiting (2)');
    const firstCard = screen.getByText('First Student').closest('article');
    const lateCard = screen.getByText('Late Student').closest('article');
    await user.click(within(firstCard!).getByRole('checkbox', { name: 'Select for grouping' }));
    await user.click(within(lateCard!).getByRole('checkbox', { name: 'Select for grouping' }));
    await user.click(screen.getByRole('button', { name: 'Group Selected' }));
    await waitFor(() => {
      expect(service.groupTutorStudents).toHaveBeenCalledWith('session-1', ['first', 'late']);
    });
  });

  it('shows a useful error if the queue fails to load', async () => {
    vi.mocked(service.fetchTutorQueue).mockRejectedValue(new Error('Database unavailable'));
    renderPage();
    expect(await screen.findByRole('alert')).toHaveTextContent('Database unavailable');
  });

  it('shows a status update error when Supabase rejects an action', async () => {
    const user = userEvent.setup();
    vi.mocked(service.updateTutorQueueStatus).mockRejectedValue(new Error('permission denied'));
    renderPage();
    const student = (await screen.findByText('First Student')).closest('article');
    await user.click(within(student!).getByRole('button', { name: 'Helping' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('permission denied');
  });

  it('refreshes the queue when a realtime change is received', async () => {
    renderPage();
    await screen.findByText('Waiting (2)');
    await waitFor(() => expect(mock.realtimeCallback).toBeTypeOf('function'));
    mock.realtimeCallback?.();
    await waitFor(() => expect(service.fetchTutorQueue).toHaveBeenCalledTimes(2));
  });
});
