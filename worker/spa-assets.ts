import {
  isSpaDocumentPathname,
  isStaticAssetPathname,
} from '../shared/site-routing.js';

export async function serveIndexHtml(
  request: Request,
  assets: Fetcher,
  status: number,
): Promise<Response> {
  const indexUrl = new URL('/index.html', request.url);
  const indexRequest = new Request(indexUrl.toString(), {
    method: request.method === 'HEAD' ? 'HEAD' : 'GET',
    headers: request.headers,
  });
  const indexResponse = await assets.fetch(indexRequest);
  if (!indexResponse.ok) {
    return new Response('Not Found', { status: 404, headers: { 'content-type': 'text/plain' } });
  }
  const headers = new Headers(indexResponse.headers);
  headers.set('content-type', 'text/html; charset=utf-8');
  return new Response(indexResponse.body, { status, headers });
}

export async function routeStaticAndSpa(
  request: Request,
  assets: Fetcher,
): Promise<Response | null> {
  const url = new URL(request.url);
  const { pathname } = url;

  if (isStaticAssetPathname(pathname)) {
    return assets.fetch(request);
  }

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  if (isSpaDocumentPathname(pathname)) {
    return serveIndexHtml(request, assets, 200);
  }

  return serveIndexHtml(request, assets, 404);
}