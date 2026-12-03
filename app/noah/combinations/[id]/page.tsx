import { redirect } from 'next/navigation';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect('/noah?' + new URLSearchParams({ revenueAgent: id }) + '#timeline');
}
