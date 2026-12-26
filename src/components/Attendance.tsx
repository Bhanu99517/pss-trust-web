import FaceAttendance from './FaceAttendance';

export default function Attendance() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-slate-50 px-4 py-8 text-slate-900">
      <section className="w-full max-w-md" aria-labelledby="daily-title">
        <header className="mb-6 text-center">
          <img src="/icon-192.png" alt="PSS Trust" width="68" height="68" className="mx-auto mb-4" />
          <h1 id="daily-title" className="text-2xl font-bold tracking-tight sm:text-3xl">Daily Attendance</h1>
        </header>
        <FaceAttendance mode="check-in" />
      </section>
    </main>
  );
}
