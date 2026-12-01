import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import JoinQueueForm from './JoinQueueForm';

// JoinQueueForm uses <Link>, so it needs a Router around it in tests. It previews
// against the first open mock session (CS180). These tests cover the topic list,
// the empty-question guard, and the confirmation after joining.
function renderForm() {
  return render(
    <MemoryRouter>
      <JoinQueueForm />
    </MemoryRouter>
  );
}

describe('JoinQueueForm', () => {
  it('offers the standard discussion topics', () => {
    renderForm();
    for (const topic of ['Homework', 'Lab', 'Exam review', 'Concept question', 'Other']) {
      expect(screen.getByRole('option', { name: topic })).toBeInTheDocument();
    }
  });

  it('keeps Join disabled until a question is typed', async () => {
    const user = userEvent.setup();
    renderForm();

    const join = screen.getByRole('button', { name: 'Join line' });
    expect(join).toBeDisabled();

    await user.type(screen.getByLabelText(/your question/i), 'Segfault on delete');
    expect(join).toBeEnabled();
  });

  it('does not enable Join for a whitespace-only question', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.type(screen.getByLabelText(/your question/i), '   ');
    expect(screen.getByRole('button', { name: 'Join line' })).toBeDisabled();
  });

  it('shows the in-line confirmation after submitting with a question', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.type(screen.getByLabelText(/your question/i), 'Segfault on delete');
    await user.click(screen.getByRole('button', { name: 'Join line' }));

    expect(screen.getByText(/in line for CS180/i)).toBeInTheDocument();
  });
});
