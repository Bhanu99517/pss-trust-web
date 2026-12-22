/**
 * PSS Trust — super incharge dashboard entry point.
 * Replace src/components/SuperInchargeDashboard.tsx.
 *
 * Requires StaffDashboard.tsx and the verified App.tsx SessionGate.
 * Attendance access is limited to explicitly assigned branches.
 * Keep the route and feature flags disabled until staging tests pass.
 */
import StaffDashboard from './StaffDashboard';

interface SuperInchargeDashboardProps {
  onLogout: () => void;
  // Preserved for App.tsx compatibility. Password management remains paused.
  onChangePassword: () => void;
}

export default function SuperInchargeDashboard({ onLogout }: SuperInchargeDashboardProps) {
  return <StaffDashboard expectedRole="super_incharge" onLogout={onLogout} />;
}
