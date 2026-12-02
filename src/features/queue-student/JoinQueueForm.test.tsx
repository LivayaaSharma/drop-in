import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import type { OfficeHour } from '../schedule/types';
import * as queueService from './supabaseQueueService';
import JoinQueueForm from './JoinQueueForm';

// Mock the data layer so these tests never touch Supabase. We mock the client
// too, so auto-mocking the service doesn't try to read env vars.
vi.mock('../../lib/supabase', () => ({ supabase: {} }));
vi.mock('./supabaseQueueService');
vi.mock('../../context/useAuth', () => ({
  useAuth: () => ({ user: { id: 'stu-1' } }),
}));

const openSession: OfficeHour = {
  id: 'oh-1',
  host_id: 'tutor-1',
  course: 'CS180',
  topic: 'React',
  location: 'WCH 110',
  starts_at: '2026-10-30T14:00:00Z',
  ends_at: '2026-10-30T16:00:00Z',
  status: 'open',
};

function renderForm() {
  return render(
    <MemoryRouter initialEntries={['/join?officeHoursId=oh-1']}>
      <JoinQueueForm />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(queueService.fetchSession).mockResolvedValue(openSession);
});

describe('JoinQueueForm', () => {
  it('offers the standard discussion topics once the session loads', async () => {
    renderForm();
    expect(await screen.findByRole('option', { name: 'Homework' })).toBeInTheDocument();
    for (const topic of ['Lab', 'Exam review', 'Concept question', 'Other']) {
      expect(screen.getByRole('option', { name: topic })).toBeInTheDocument();
    }
  });

  it('keeps Join disabled until a question is typed', async () => {
    const user = userEvent.setup();
    renderForm();

    const join = await screen.findByRole('button', { name: 'Join line' });
    expect(join).toBeDisabled();

    await user.type(screen.getByLabelText(/your question/i), 'Segfault on delete');
    expect(join).toBeEnabled();
  });

  it('joins with the session, topic, and question on submit', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.type(
      await screen.findByLabelText(/your question/i),
      'Segfault on delete',
    );
    await user.click(screen.getByRole('button', { name: 'Join line' }));

    expect(queueService.joinQueue).toHaveBeenCalledWith(
      'oh-1',
      'stu-1',
      'Homework',
      'Segfault on delete',
    );
  });
});
