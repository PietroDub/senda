import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = {
  title: 'senda — agenda com cuidado',
  description: 'Um espaço tranquilo para cuidar da rotina do consultório.',
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
