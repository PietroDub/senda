import { SessionResponse } from '@/components/session-response';

export default async function RespondPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <SessionResponse token={token} />;
}
