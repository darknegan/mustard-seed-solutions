export type ClientTodoStatus = 'open' | 'done' | 'cancelled';

export function clientTodoStatusLabel(status: string): string {
  switch (status) {
    case 'open':
      return 'Open';
    case 'done':
      return 'Done';
    case 'cancelled':
      return 'Cancelled';
    default:
      return status;
  }
}

export function isKnownClientTodoStatus(status: string): status is ClientTodoStatus {
  return status === 'open' || status === 'done' || status === 'cancelled';
}