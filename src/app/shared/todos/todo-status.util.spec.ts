import {
  clientTodoStatusLabel,
  isKnownClientTodoStatus,
} from './todo-status.util';

describe('todo-status.util', () => {
  it('labels known statuses', () => {
    expect(clientTodoStatusLabel('open')).toBe('Open');
    expect(clientTodoStatusLabel('done')).toBe('Done');
    expect(clientTodoStatusLabel('cancelled')).toBe('Cancelled');
  });

  it('passes through unknown status strings', () => {
    expect(clientTodoStatusLabel('pending')).toBe('pending');
  });

  it('narrows known client todo statuses', () => {
    expect(isKnownClientTodoStatus('open')).toBe(true);
    expect(isKnownClientTodoStatus('done')).toBe(true);
    expect(isKnownClientTodoStatus('cancelled')).toBe(true);
    expect(isKnownClientTodoStatus('archived')).toBe(false);
  });
});