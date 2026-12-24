import { routes } from './app.routes';

describe('app routes', () => {
  it('uses a NotFound page for unknown paths instead of redirecting home', () => {
    const wildcard = routes.find((route) => route.path === '**');
    expect(wildcard?.redirectTo).toBeUndefined();
    expect(typeof wildcard?.component).toBe('function');
    expect(wildcard?.data?.['notFound']).toBe(true);
  });
});