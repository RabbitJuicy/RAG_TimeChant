'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export function AssignStaff({
  conversationId,
  staff,
  assignedTo,
  assigneeName,
}: {
  conversationId: string;
  staff: { id: string; display_name: string }[];
  assignedTo: string | null;
  assigneeName: string | null;
}) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [pendingId, setPendingId] = useState('');
  const [handedTo, setHandedTo] = useState('');

  async function assign(person: { id: string; display_name: string }) {
    setError('');
    setPendingId(person.id);
    const response = await fetch(`/api/conversations/${conversationId}/assign`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ staff_id: person.id }),
    });
    setPendingId('');
    const payload = (await response.json().catch(() => null)) as { error?: { message?: string }; assignee?: string } | null;
    if (!response.ok) {
      setError(payload?.error?.message ?? 'Could not hand this email to a colleague');
      return;
    }
    setHandedTo(payload?.assignee ?? person.display_name);
    router.refresh();
  }

  return (
    <div className="mx-6 rounded-xl border border-border bg-bg-card p-4">
      <p className="text-[13px] text-accent">Hand to a colleague</p>
      <p className="mt-1 text-[13px] text-text-secondary">
        Names here come from Staff. Add a colleague there, and a button with that name appears here. Press the name to hand this email to them.
      </p>
      <p className="mt-2 text-[15px]">Followed by {assigneeName ?? 'nobody yet'}</p>
      {staff.length === 0 ? (
        <p className="mt-3 text-[13px] text-text-secondary">No staff yet. Add colleagues on the Staff page.</p>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          {staff.map((person) => {
            const selected = person.id === assignedTo;
            return (
              <button
                key={person.id}
                type="button"
                onClick={() => assign(person)}
                disabled={pendingId.length > 0}
                className={`h-10 rounded-lg px-4 ${
                  selected ? 'bg-accent text-white' : 'border border-border bg-bg-card hover:bg-bg-hover'
                } disabled:opacity-60`}
              >
                {pendingId === person.id ? 'Handing over' : person.display_name}
              </button>
            );
          })}
        </div>
      )}
      {handedTo ? <p className="mt-3 text-[13px] text-success">Handed to {handedTo}. They follow this email.</p> : null}
      {error ? <p className="mt-3 text-[13px] text-danger">{error}</p> : null}
    </div>
  );
}
