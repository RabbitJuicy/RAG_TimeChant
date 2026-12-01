export type Profile = {
  id: string;
  email: string;
  display_name: string;
  role: 'admin' | 'staff';
  is_active: boolean;
  notify_new_conversation: boolean;
  notify_customer_reply: boolean;
};

export type ConversationStatus = 'unassigned' | 'in_progress' | 'closed';

export type FolderKey = 'unassigned' | 'mine' | 'drafts' | 'assigned' | 'closed';

export type FolderCounts = Record<FolderKey, number>;

export type MailboxCounts = FolderCounts & {
  id: string;
  address: string;
  display_name: string;
};

export type ConversationListItem = {
  id: string;
  customer_name: string | null;
  customer_email: string;
  subject: string;
  snippet: string | null;
  category: string | null;
  status: ConversationStatus;
  is_read: boolean;
  last_message_at: string;
  assigned_to: string | null;
};
