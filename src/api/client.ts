import createClient, { type Middleware } from 'openapi-fetch';
import { parseApiError } from './errors';
import type { paths } from './schema';
import { sessionMarker } from './sessionMarker';

/**
 * As rotas do back não têm prefixo /api. Em dev e no preview, o proxy do
 * Vite recebe /api e repassa para http://localhost:3000 sem o prefixo.
 */
export const API_BASE_URL = '/api';

let onUnauthorized: (() => void) | null = null;

// Marca de sessão que valia no envio de cada requisição, lida no onRequest.
const sessionSentBy = new WeakMap<Request, string>();

/**
 * Registra o que fazer quando a sessão cai (401 numa requisição que saiu com
 * sessão), por exemplo mandar para o login. `null` remove o callback.
 */
export function setOnUnauthorized(callback: (() => void) | null): void {
  onUnauthorized = callback;
}

// Rotas em que se entra sem sessão. Um 401 delas (senha errada) não é sessão
// caindo: a marca atual continua e o onUnauthorized não é chamado. Tipadas
// pelo contrato: rota renomeada no back vira erro de tipo. Exportada para o
// client.spec.ts conferir a lista contra o contrato.
export const NO_AUTH_PATHS: ReadonlySet<string> = new Set<keyof paths>([
  '/auth/login',
  '/auth/register',
]);

// O logout não documenta 401: se vier um, é falha comum do "Sair".
const LOGOUT_PATH: keyof paths = '/auth/logout';

/**
 * Middleware de sessão de um cliente. Não põe header nenhum: quem autentica é
 * o cookie HttpOnly, que o fetch manda sozinho para a própria origem. Aqui só
 * se percebe a sessão caindo, e só nas respostas da origem do baseUrl do
 * cliente (o openapi-fetch aceita baseUrl por chamada).
 */
function createSessionMiddleware(apiOrigin: string): Middleware {
  return {
    onRequest({ request, schemaPath }) {
      if (NO_AUTH_PATHS.has(schemaPath)) return request;
      if (schemaPath === LOGOUT_PATH) return request;
      if (new URL(request.url).origin !== apiOrigin) return request;
      const marker = sessionMarker.get();
      if (marker !== null) sessionSentBy.set(request, marker);
      return request;
    },
    onResponse({ request, response }) {
      if (response.status !== 401) return;
      const sentMarker = sessionSentBy.get(request);
      // 401 sem sessão (ex.: login com senha errada) não é sessão caindo.
      if (sentMarker === undefined) return;
      // Se outro login gravou uma marca nova enquanto esta requisição estava
      // em andamento, o 401 é da sessão antiga: não derruba a nova.
      if (sessionMarker.get() !== sentMarker) return;
      sessionMarker.clear();
      onUnauthorized?.();
    },
  };
}

/** Cliente tipado pelo contrato (src/api/schema.d.ts). */
export function createApiClient({
  baseUrl = API_BASE_URL,
}: { baseUrl?: string } = {}) {
  const client = createClient<paths>({
    baseUrl,
    // Busca o fetch global a cada chamada: o openapi-fetch guardaria a
    // referência de quando o cliente foi criado, e um fetch instalado depois
    // (MSW nos testes, polyfill) seria ignorado.
    fetch: (input: Request, init?: RequestInit) =>
      globalThis.fetch(input, init),
  });
  client.use(
    createSessionMiddleware(new URL(baseUrl, globalThis.location?.href).origin),
  );
  return client;
}

// /api resolvido contra a origem da página: no navegador é o mesmo destino
// do caminho relativo; nos testes (jsdom) o Request do Node não aceita URL
// relativa e precisa da URL absoluta.
export const api = createApiClient({
  baseUrl: new URL(API_BASE_URL, globalThis.location.href).href,
});

type FetchResult<T> = {
  data?: T;
  error?: unknown;
  response: Response;
};

/**
 * Devolve os dados de uma resposta 2xx ou lança ApiError (com o code do
 * corpo) nas demais. Use nas queryFn/mutationFn do TanStack Query:
 * `queryFn: () => unwrap(api.GET('/auth/me'))`.
 *
 * - Um 2xx sem corpo (204) devolve `undefined`.
 * - Falha de rede ou requisição cancelada não é ApiError: o fetch rejeita
 *   com TypeError/AbortError, que passa direto. Quem trata o erro precisa de
 *   um ramo para "não é ApiError".
 */
export async function unwrap<T>(request: Promise<FetchResult<T>>): Promise<T> {
  const { data, error, response } = await request;
  if (!response.ok) throw parseApiError(response, error);
  return data as T;
}
