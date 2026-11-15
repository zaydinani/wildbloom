import { notFound } from 'next/navigation';

// Unknown dashboard URLs get the dashboard's own not-found page, not the shop's.
export default function AdminCatchAllPage() {
  notFound();
}
