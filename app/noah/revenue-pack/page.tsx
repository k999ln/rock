import { redirect } from 'next/navigation';

export default function Page() {
  // Fragments from old pairing links are inherited by the redirect.
  redirect('/noah?pack=revenue');
}
