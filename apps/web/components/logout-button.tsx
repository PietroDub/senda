'use client';
import { authApi } from '@/lib/api';
export function LogoutButton() {
  return (
    <button
      className="logout-button"
      aria-label="Sair da conta"
      onClick={async () => {
        await authApi.logout();
        window.location.assign('/login');
      }}
    >
      ↗
    </button>
  );
}
