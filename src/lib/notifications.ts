// Notifications feature has been removed from the application UI.
// This helper is kept as an empty no-op to ensure backwards compatibility and no broken imports.

type NotificationInput = {
  userId?: string;
  roleTarget?: string;
  title: string;
  body: string;
  category?: string;
  link?: string;
};

export async function sendNotification(_notification: NotificationInput): Promise<void> {
  // No-op
}
