'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export type StaffRow = {
  id: string;
  email: string;
  display_name: string;
  role: 'admin' | 'staff';
  is_active: boolean;
};

export function StaffManager({
  currentUserId,
  initialStaff,
}: {
  currentUserId: string;
  initialStaff: StaffRow[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [disableId, setDisableId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const target = initialStaff.find((person) => person.id === disableId);

  async function invite(formData: FormData) {
    setError('');
    setPending(true);
    const response = await fetch('/api/admin/staff', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: String(formData.get('email') ?? ''),
        display_name: String(formData.get('display_name') ?? ''),
        role: String(formData.get('role') ?? 'staff'),
      }),
    });
    setPending(false);
    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
      setError(body?.error?.message ?? 'Invite failed');
      return;
    }
    setOpen(false);
    router.refresh();
  }

  async function patch(id: string, payload: { is_active?: boolean; role?: 'admin' | 'staff' }) {
    setError('');
    setPending(true);
    const response = await fetch(`/api/admin/staff/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    setPending(false);
    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
      setError(body?.error?.message ?? 'Update failed');
      return;
    }
    setDisableId(null);
    router.refresh();
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl">Staff</h1>
        <button
          type="button"
          onClick={() => {
            setError('');
            setOpen(true);
          }}
          className="h-10 rounded-lg bg-accent px-4 text-white hover:bg-accent-hover"
        >
          + Add staff
        </button>
      </div>
      {error && !open && !disableId ? <p className="mt-3 text-[13px] text-danger">{error}</p> : null}
      <div className="mt-4 overflow-x-auto rounded-xl border border-border bg-bg-card">
        <table className="w-full min-w-[640px] text-left text-[15px]">
          <thead className="text-[13px] text-text-secondary">
            <tr>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium">Role</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {initialStaff.map((person) => (
              <tr key={person.id} className="border-t border-border">
                <td className="px-4 py-3">{person.display_name}</td>
                <td className="px-4 py-3 text-text-secondary">{person.email}</td>
                <td className="px-4 py-3">{person.role === 'admin' ? 'Admin' : 'Staff'}</td>
                <td className="px-4 py-3">{person.is_active ? 'Active' : 'Disabled'}</td>
                <td className="px-4 py-3">
                  {person.id !== currentUserId && person.is_active ? (
                    <button type="button" className="text-text-secondary underline" onClick={() => setDisableId(person.id)}>
                      Disable
                    </button>
                  ) : null}
                  {!person.is_active ? (
                    <button
                      type="button"
                      className="text-text-secondary underline"
                      onClick={() => patch(person.id, { is_active: true })}
                    >
                      Enable
                    </button>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {open ? (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/30 px-4">
          <form action={invite} className="w-full max-w-[380px] rounded-xl border border-border bg-bg-card p-5">
            <h2 className="text-lg">Add staff</h2>
            <label className="mt-4 block text-[13px] text-text-secondary">
              Email
              <input
                name="email"
                type="email"
                required
                className="mt-1 h-10 w-full rounded-lg border border-border px-3 outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
              />
            </label>
            <label className="mt-3 block text-[13px] text-text-secondary">
              Name
              <input
                name="display_name"
                required
                className="mt-1 h-10 w-full rounded-lg border border-border px-3 outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
              />
            </label>
            <label className="mt-3 block text-[13px] text-text-secondary">
              Role
              <select
                name="role"
                defaultValue="staff"
                className="mt-1 h-10 w-full rounded-lg border border-border bg-bg-card px-3"
              >
                <option value="staff">Staff</option>
                <option value="admin">Admin</option>
              </select>
            </label>
            {error ? <p className="mt-3 text-[13px] text-danger">{error}</p> : null}
            <div className="mt-4 flex gap-2">
              <button type="button" className="h-10 flex-1 rounded-lg border border-border" onClick={() => setOpen(false)}>
                Cancel
              </button>
              <button type="submit" disabled={pending} className="h-10 flex-1 rounded-lg bg-accent text-white">
                Invite
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {target ? (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/30 px-4">
          <div className="w-full max-w-[380px] rounded-xl border border-border bg-bg-card p-5">
            <h2 className="text-lg">Disable {target.display_name}?</h2>
            <p className="mt-2 text-[13px] text-text-secondary">Their open conversations will become unassigned.</p>
            <div className="mt-4 flex gap-2">
              <button type="button" className="h-10 flex-1 rounded-lg border border-border" onClick={() => setDisableId(null)}>
                Cancel
              </button>
              <button
                type="button"
                disabled={pending}
                className="h-10 flex-1 rounded-lg bg-danger text-white"
                onClick={() => patch(target.id, { is_active: false })}
              >
                Confirm disable
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
