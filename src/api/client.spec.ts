import { http, HttpResponse } from 'msw';
import contract from '../../api/openapi.json';
import {
  errorBody as contractErrorBody,
  loginResponse,
  MARIA,
  type CurrentUser,
  type ErrorResponse,
  type LoginBody,
  type LoginResponse,
} from '../test/api';
import { server } from '../test/server';
import {
  createApiClient,
  NO_AUTH_PATHS,
  setOnUnauthorized,
  unwrap,
} from './client';
import { ApiError } from './errors';
import { sessionMarker } from './sessionMarker';

const BASE_URL = 'http://localhost/api';

/** Abre uma sessão no navegador e devolve a marca dela. */
function startSession(): string {
  sessionMarker.start();
  const marker = sessionMarker.get();
  expect(marker).not.toBeNull();
  return marker!;
}

const currentUser = {
  id: '6f1c2b8e-0000-4000-8000-000000000001',
  name: 'Maria',
  email: 'maria@example.com',
  createdAt: '2026-11-10T12:00:00.000Z',
  roles: ['USER'],
};

function errorBody(statusCode: number, code: string, message: string) {
  return {
    statusCode,
    code,
    error: 'Erro',
    message,
    path: '/x',
    timestamp: '2026-11-10T12:00:00.000Z',
  };
}

/** Responde GET /auth/me e guarda o header Authorization recebido. */
function captureAuthorization(): { value: string | null | undefined } {
  const captured: { value: string | null | undefined } = { value: undefined };
  server.use(
    http.get(`${BASE_URL}/auth/me`, ({ request }) => {
      captured.value = request.headers.get('Authorization');
      return HttpResponse.json(currentUser);
    }),
  );
  return captured;
}

function respondMeWith401() {
  server.use(
    http.get(`${BASE_URL}/auth/me`, () =>
      HttpResponse.json(errorBody(401, 'UNAUTHENTICATED', 'Token inválido'), {
        status: 401,
      }),
    ),
  );
}

describe('cliente da API', () => {
  // Criado de propósito aqui, antes do server.listen() do setup: assim a
  // suíte também prova que o cliente lê o fetch global a cada chamada (com a
  // referência guardada na criação, as requisições iriam para a rede).
  const api = createApiClient({ baseUrl: BASE_URL });

  beforeEach(() => {
    sessionMarker.clear();
  });

  afterEach(() => {
    setOnUnauthorized(null);
  });

  describe('cookie de sessão', () => {
    it.each([
      ['GET', () => api.GET('/auth/me')],
      ['POST', () => api.POST('/auth/logout')],
    ])('o %s sai com credentials same-origin', async (_method, send) => {
      // Conferido no fetch, não no handler: o MSW entrega ao handler um
      // Request sempre com credentials "same-origin", seja qual for o enviado.
      server.use(
        http.all(
          `${BASE_URL}/*`,
          () => new HttpResponse(null, { status: 204 }),
        ),
      );
      const sent = vi.spyOn(globalThis, 'fetch');
      onTestFinished(() => sent.mockRestore());

      await send();

      expect(sent).toHaveBeenCalledTimes(1);
      const [input, init] = sent.mock.calls[0]!;
      expect(new Request(input, init).credentials).toBe('same-origin');
    });
  });

  describe('header Authorization', () => {
    it('não envia Authorization quando não há sessão', async () => {
      const captured = captureAuthorization();

      await api.GET('/auth/me');

      expect(captured.value).toBeNull();
    });

    it('não envia Authorization com sessão aberta: quem vai é o cookie', async () => {
      startSession();
      const captured = captureAuthorization();

      await api.GET('/auth/me');

      expect(captured.value).toBeNull();
    });

    it('não envia Authorization para outra origem mesmo com sessão aberta', async () => {
      startSession();
      const captured: { value: string | null | undefined } = {
        value: undefined,
      };
      server.use(
        http.get<never, never, CurrentUser>(
          'http://outra-origem.test/api/auth/me',
          ({ request }) => {
            captured.value = request.headers.get('Authorization');
            return HttpResponse.json(MARIA.user);
          },
        ),
      );

      await api.GET('/auth/me', { baseUrl: 'http://outra-origem.test/api' });

      expect(captured.value).toBeNull();
    });

    it('não envia Authorization no POST /auth/login mesmo com sessão aberta', async () => {
      startSession();
      const captured: { value: string | null | undefined } = {
        value: undefined,
      };
      server.use(
        http.post<never, LoginBody, LoginResponse>(
          `${BASE_URL}/auth/login`,
          ({ request }) => {
            captured.value = request.headers.get('Authorization');
            return HttpResponse.json(loginResponse(MARIA));
          },
        ),
      );

      await api.POST('/auth/login', {
        body: { email: 'maria@example.com', password: 'senha12345' },
      });

      expect(captured.value).toBeNull();
    });

    it('não envia Authorization no POST /auth/register mesmo com sessão aberta', async () => {
      startSession();
      const captured: { value: string | null | undefined } = {
        value: undefined,
      };
      server.use(
        http.post<never, never, ErrorResponse>(
          `${BASE_URL}/auth/register`,
          ({ request }) => {
            captured.value = request.headers.get('Authorization');
            return HttpResponse.json(
              contractErrorBody(
                409,
                'EMAIL_ALREADY_REGISTERED',
                'E-mail já cadastrado',
              ),
              { status: 409 },
            );
          },
        ),
      );

      await api.POST('/auth/register', {
        body: {
          name: 'Maria',
          email: 'maria@example.com',
          password: 'senha12345',
        },
      });

      expect(captured.value).toBeNull();
    });
  });

  describe('401', () => {
    it('não apaga a marca nem chama o onUnauthorized num 401 do POST /auth/login com sessão aberta', async () => {
      const marker = startSession();
      const onUnauthorized = vi.fn();
      setOnUnauthorized(onUnauthorized);
      server.use(
        http.post<never, LoginBody, ErrorResponse>(
          `${BASE_URL}/auth/login`,
          () =>
            HttpResponse.json(
              contractErrorBody(
                401,
                'INVALID_CREDENTIALS',
                'E-mail ou senha inválidos',
              ),
              { status: 401 },
            ),
        ),
      );

      await api.POST('/auth/login', {
        body: { email: 'maria@example.com', password: 'senha-errada' },
      });

      expect(sessionMarker.get()).toBe(marker);
      expect(onUnauthorized).not.toHaveBeenCalled();
    });

    it('apaga a marca e chama o onUnauthorized quando a requisição saiu com sessão', async () => {
      startSession();
      const clearSpy = vi.spyOn(sessionMarker, 'clear');
      const onUnauthorized = vi.fn();
      setOnUnauthorized(onUnauthorized);
      respondMeWith401();

      await api.GET('/auth/me');

      expect(clearSpy).toHaveBeenCalledTimes(1);
      expect(sessionMarker.get()).toBeNull();
      expect(onUnauthorized).toHaveBeenCalledTimes(1);
    });

    it('não chama o onUnauthorized num 401 de rota autenticada sem sessão', async () => {
      const clearSpy = vi.spyOn(sessionMarker, 'clear');
      const onUnauthorized = vi.fn();
      setOnUnauthorized(onUnauthorized);
      respondMeWith401();

      await api.GET('/auth/me');

      expect(onUnauthorized).not.toHaveBeenCalled();
      expect(clearSpy).not.toHaveBeenCalled();
    });

    it('não derruba a sessão num 401 do POST /auth/logout', async () => {
      const marker = startSession();
      const onUnauthorized = vi.fn();
      setOnUnauthorized(onUnauthorized);
      server.use(
        http.post(`${BASE_URL}/auth/logout`, () =>
          HttpResponse.json(
            errorBody(401, 'UNAUTHENTICATED', 'Token inválido'),
            { status: 401 },
          ),
        ),
      );

      await api.POST('/auth/logout');

      expect(sessionMarker.get()).toBe(marker);
      expect(onUnauthorized).not.toHaveBeenCalled();
    });

    it('não derruba a sessão num 401 de outra origem', async () => {
      const marker = startSession();
      const onUnauthorized = vi.fn();
      setOnUnauthorized(onUnauthorized);
      server.use(
        http.get('http://outra-origem.test/api/auth/me', () =>
          HttpResponse.json(
            errorBody(401, 'UNAUTHENTICATED', 'Token inválido'),
            { status: 401 },
          ),
        ),
      );

      await api.GET('/auth/me', { baseUrl: 'http://outra-origem.test/api' });

      expect(sessionMarker.get()).toBe(marker);
      expect(onUnauthorized).not.toHaveBeenCalled();
    });

    it('não chama o onUnauthorized num 401 sem sessão (login com senha errada)', async () => {
      const clearSpy = vi.spyOn(sessionMarker, 'clear');
      const onUnauthorized = vi.fn();
      setOnUnauthorized(onUnauthorized);
      server.use(
        http.post(`${BASE_URL}/auth/login`, () =>
          HttpResponse.json(
            errorBody(401, 'INVALID_CREDENTIALS', 'Credenciais inválidas'),
            { status: 401 },
          ),
        ),
      );

      await api.POST('/auth/login', {
        body: { email: 'maria@example.com', password: 'senha-errada' },
      });

      expect(onUnauthorized).not.toHaveBeenCalled();
      expect(clearSpy).not.toHaveBeenCalled();
    });

    it('não apaga a marca de um login novo feito enquanto a requisição antiga estava em andamento', async () => {
      const old = startSession();
      const onUnauthorized = vi.fn();
      setOnUnauthorized(onUnauthorized);
      let fresh: string | null = null;
      server.use(
        http.get(`${BASE_URL}/auth/me`, () => {
          fresh = startSession();
          return HttpResponse.json(
            errorBody(401, 'UNAUTHENTICATED', 'Token inválido'),
            { status: 401 },
          );
        }),
      );

      await api.GET('/auth/me');

      expect(fresh).not.toBe(old);
      expect(sessionMarker.get()).toBe(fresh);
      expect(onUnauthorized).not.toHaveBeenCalled();
    });

    it('apaga a marca sem quebrar quando não há onUnauthorized registrado', async () => {
      startSession();
      respondMeWith401();

      await expect(api.GET('/auth/me')).resolves.toBeDefined();
      expect(sessionMarker.get()).toBeNull();
    });

    it('não chama o onUnauthorized numa resposta 200 com sessão', async () => {
      const marker = startSession();
      const onUnauthorized = vi.fn();
      setOnUnauthorized(onUnauthorized);
      captureAuthorization();

      await api.GET('/auth/me');

      expect(onUnauthorized).not.toHaveBeenCalled();
      expect(sessionMarker.get()).toBe(marker);
    });
  });

  describe('outras falhas', () => {
    it('não apaga a marca nem chama o onUnauthorized num 403 com sessão', async () => {
      const marker = startSession();
      const onUnauthorized = vi.fn();
      setOnUnauthorized(onUnauthorized);
      server.use(
        http.get(`${BASE_URL}/auth/me`, () =>
          HttpResponse.json(errorBody(403, 'FORBIDDEN', 'Sem permissão'), {
            status: 403,
          }),
        ),
      );

      await api.GET('/auth/me');

      expect(sessionMarker.get()).toBe(marker);
      expect(onUnauthorized).not.toHaveBeenCalled();
    });

    it('rejeita com erro de rede (não ApiError) sem apagar a marca nem chamar o onUnauthorized', async () => {
      const marker = startSession();
      const onUnauthorized = vi.fn();
      setOnUnauthorized(onUnauthorized);
      server.use(http.get(`${BASE_URL}/auth/me`, () => HttpResponse.error()));

      const error = await unwrap(api.GET('/auth/me')).catch((e: unknown) => e);

      expect(error).toBeInstanceOf(TypeError);
      expect(error).not.toBeInstanceOf(ApiError);
      expect(sessionMarker.get()).toBe(marker);
      expect(onUnauthorized).not.toHaveBeenCalled();
    });
  });

  describe('unwrap', () => {
    it('devolve os dados de uma resposta 2xx', async () => {
      captureAuthorization();

      const user = await unwrap(api.GET('/auth/me'));

      expect(user.email).toBe('maria@example.com');
    });

    it('transforma um 4xx em ApiError com o code do corpo', async () => {
      const id = '6f1c2b8e-0000-4000-8000-000000000002';
      server.use(
        http.get(`${BASE_URL}/listings/${id}`, () =>
          HttpResponse.json(
            errorBody(404, 'LISTING_NOT_FOUND', 'Anúncio não encontrado'),
            { status: 404 },
          ),
        ),
      );

      const error = await unwrap(
        api.GET('/listings/{id}', { params: { path: { id } } }),
      ).catch((e: unknown) => e);

      expect(error).toBeInstanceOf(ApiError);
      expect(error).toMatchObject({
        status: 404,
        code: 'LISTING_NOT_FOUND',
        message: 'Anúncio não encontrado',
      });
    });

    it('transforma um 4xx com corpo vazio em ApiError UNKNOWN com a mensagem padrão', async () => {
      server.use(
        http.get(
          `${BASE_URL}/auth/me`,
          () => new HttpResponse(null, { status: 403 }),
        ),
      );

      const error = await unwrap(api.GET('/auth/me')).catch((e: unknown) => e);

      expect(error).toBeInstanceOf(ApiError);
      expect(error).toMatchObject({
        status: 403,
        code: 'UNKNOWN',
        message: 'Você não tem permissão para esta ação',
      });
    });

    it('transforma um 502 com HTML de proxy em ApiError UNKNOWN com a mensagem padrão', async () => {
      server.use(
        http.get(
          `${BASE_URL}/auth/me`,
          () =>
            new HttpResponse('<html><body>Bad Gateway</body></html>', {
              status: 502,
              headers: { 'Content-Type': 'text/html' },
            }),
        ),
      );

      const error = await unwrap(api.GET('/auth/me')).catch((e: unknown) => e);

      expect(error).toBeInstanceOf(ApiError);
      expect(error).toMatchObject({
        status: 502,
        code: 'UNKNOWN',
        message: 'Erro no servidor. Tente de novo mais tarde',
      });
    });

    it('preserva um code que o front não conhece vindo da API', async () => {
      server.use(
        http.get(`${BASE_URL}/auth/me`, () =>
          HttpResponse.json(
            errorBody(409, 'CODIGO_NOVO_QUALQUER', 'Algo novo aconteceu'),
            { status: 409 },
          ),
        ),
      );

      const error = await unwrap(api.GET('/auth/me')).catch((e: unknown) => e);

      expect(error).toBeInstanceOf(ApiError);
      expect(error).toMatchObject({
        status: 409,
        code: 'CODIGO_NOVO_QUALQUER',
        message: 'Algo novo aconteceu',
      });
    });
  });
});

describe('NO_AUTH_PATHS', () => {
  type Operation = { security?: unknown; responses?: Record<string, unknown> };

  it('inclui toda rota pública do contrato que documenta 401', () => {
    // Rota sem security que pode responder 401 (ex.: credencial errada):
    // se o cliente lembrasse a sessão nela, um 401 derrubaria a aberta.
    const paths = contract.paths as Record<string, Record<string, Operation>>;
    const publicWith401 = Object.entries(paths)
      .filter(([, operations]) =>
        Object.values(operations).some(
          (operation) =>
            operation.security === undefined &&
            operation.responses?.['401'] !== undefined,
        ),
      )
      .map(([path]) => path);

    expect(publicWith401.length).toBeGreaterThan(0);
    expect([...NO_AUTH_PATHS]).toEqual(expect.arrayContaining(publicWith401));
  });
});
