import AuthGuard from '@/components/AuthGuard';
import Sidebar from '@/components/layout/Sidebar';
import { NavProvider } from '@/components/layout/NavContext';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard>
      <NavProvider>
        <div className="flex h-dvh overflow-hidden bg-bg">
          <Sidebar />
          <main className="flex-1 flex flex-col overflow-hidden min-w-0">
            {children}
          </main>
        </div>
      </NavProvider>
    </AuthGuard>
  );
}
