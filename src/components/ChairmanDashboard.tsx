/**
 * PSS Trust — chairman dashboard entry point.
 * Replace src/components/ChairmanDashboard.tsx.
 *
 * Requires the shared StaffDashboard.tsx and the verified App.tsx SessionGate.
 * Keep the route and security flags disabled until staging tests pass.
 * All attendance branch access must be explicitly granted in the database;
 * the chairman role alone does not confer access to every student.
 */
import StaffDashboard from './StaffDashboard';

interface ChairmanDashboardProps {
  // Retained only for compatibility with the existing App.tsx call site.
  // Never read, display, forward or trust the old browser student list.
  students: readonly unknown[];
  onLogout: () => void;
  // Password administration is paused until its secure replacement is ready.
  onChangePassword: () => void;
}

export default function ChairmanDashboard({ onLogout }: ChairmanDashboardProps) {
  return <StaffDashboard expectedRole="chairman" onLogout={onLogout} />;
}
