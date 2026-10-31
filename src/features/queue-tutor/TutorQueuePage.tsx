
import { mockQueue } from "./mockQueue";

export default function TutorQueuePage() {
    // ...mockQueue creates a copy so we don't modify the original array.
  const students = [...mockQueue].sort( // Compares timestamps, placing earlier arrivals first.
    (a, b) =>
      new Date(a.joinedAt).getTime() -
      new Date(b.joinedAt).getTime()
  );

  return (
    <main className="mx-auto max-w-4xl p-6">
      <h1 className="text-3xl font-bold">
        Tutor Queue
      </h1>

      <p className="mt-2 text-gray-600">
        {students.length} students waiting
      </p>

      <div className="mt-6 space-y-4">
        {students.map((student, index) => ( // Generates a React element for every student.
          <article
            key={student.id} // Helps React track individual queue entries. 
            className="rounded-lg border p-4"
          >
            <h2 className="text-xl font-semibold">
              #{index + 1} - {student.studentName}
            </h2>

            <p className="mt-2">
              <strong>Topic:</strong> {student.topic}
            </p>

            <p>
              <strong>Question:</strong> {student.question}
            </p>
          </article>
        ))}
      </div>
    </main>
  );
}
