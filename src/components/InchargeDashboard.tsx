/**
 * PSS Trust — branch incharge dashboard entry point.
 * Replace src/components/InchargeDashboard.tsx.
 *
 * Requires StaffDashboard.tsx and the verified App.tsx SessionGate.
 * Attendance access is limited to branches explicitly assigned to the
 * verified staff principal. No browser-stored branch or role is trusted.
 * Keep the route and feature flags disabled until staging tests pass.
 */
import StaffDashboard from './StaffDashboard';

interface InchargeDashboardProps {
  onLogout: () => void;
  // Preserved for App.tsx compatibility. Password management remains paused.
  onChangePassword: () => void;
}

export default function InchargeDashboard({ onLogout }: InchargeDashboardProps) {
  return <StaffDashboard expectedRole="branch_incharge" onLogout={onLogout} />;
}
