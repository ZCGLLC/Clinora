export const DEMO_LIMITS = {
  registeredUsers: 30,
  messagesPerConversation: 200,
  messagesTotal: 2000,
  messageLength: 2000,
  reportsPerUser: 20,
  bookingsTotal: 400,
  bookingNotes: 500,
  fullName: 80,
  email: 120,
  phone: 30,
  password: 72,
} as const;

export function clip(value: string, max: number): string {
  return value.trim().slice(0, max);
}
