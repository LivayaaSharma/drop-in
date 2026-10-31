import { useState } from 'react';
import type { NewOfficeHour } from './types';

type Props = {
  onSubmit: (block: NewOfficeHour) => void;
};

const inputClass =
  'w-full rounded-control border border-line-strong bg-field px-3 py-2 text-ink';

export default function AddOfficeHoursForm({ onSubmit }: Props) {
  const [course, setCourse] = useState('');
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [location, setLocation] = useState('');
  const [topic, setTopic] = useState('');
  const [error, setError] = useState('');

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!course.trim() || !date || !startTime || !endTime || !location.trim()) {
      setError(
        'Please fill in course, date, start time, end time, and location.',
      );
      return;
    }
    if (endTime <= startTime) {
      setError('End time must be after the start time.');
      return;
    }

    onSubmit({
      course: course.trim(),
      location: location.trim(),
      topic: topic.trim() || undefined,
      starts_at: `${date}T${startTime}:00`,
      ends_at: `${date}T${endTime}:00`,
    });

    setCourse('');
    setDate('');
    setStartTime('');
    setEndTime('');
    setLocation('');
    setTopic('');
    setError('');
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-card border border-line bg-card p-6"
    >
      <h2 className="font-display text-xl text-ink">Add office hours</h2>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="course" className="text-ink">
            Course
          </label>
          <input
            id="course"
            className={inputClass}
            value={course}
            onChange={(e) => setCourse(e.target.value)}
            placeholder="CS10B"
          />
        </div>
        <div>
          <label htmlFor="location" className="text-ink">
            Location
          </label>
          <input
            id="location"
            className={inputClass}
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="WCH 110 or a Zoom link"
          />
        </div>
        <div>
          <label htmlFor="date" className="text-ink">
            Date
          </label>
          <input
            id="date"
            type="date"
            className={inputClass}
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="topic" className="text-ink">
            Topic (optional)
          </label>
          <input
            id="topic"
            className={inputClass}
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="start" className="text-ink">
            Start time
          </label>
          <input
            id="start"
            type="time"
            className={inputClass}
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="end" className="text-ink">
            End time
          </label>
          <input
            id="end"
            type="time"
            className={inputClass}
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
          />
        </div>
      </div>

      {error && (
        <p className="mt-4 rounded-control bg-problem-bg px-3 py-2 text-problem-fg">
          {error}
        </p>
      )}

      <button
        type="submit"
        className="mt-4 rounded-control bg-olive px-5 py-3 text-cream"
      >
        Add office hours
      </button>
    </form>
  );
}
