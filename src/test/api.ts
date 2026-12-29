import { http, HttpResponse } from 'msw';
import type { components, paths } from '../api/schema';
import { serverSession } from './serverSession';

type Schemas = components['schemas'];
export type CurrentUser = Schemas['CurrentUserResponseDto'];
export type LoginBody = Schemas['LoginDto'];
export type LoginResponse = Schemas['LoginResponseDto'];
export type RegisterBody = Schemas['RegisterDto'];
export type UserResponse = Schemas['UserResponseDto'];
export type ErrorResponse = Schemas['ErrorResponseDto'];

/**
 * URL da API nos testes: o cliente do app usa /api resolvido contra a origem
 * da página (no jsdom, http://localhost:3000).
 */
export const API_URL = new URL('/api', globalThis.location.href).href;

export const MARIA = {
  user: {
    id: '6f1c2b8e-0000-4000-8000-000000000001',
    name: 'Maria Souza',
    email: 'maria@example.com',
    createdAt: '2026-11-10T12:00:00.000Z',
    roles: ['USER'],
    emailVerified: true,
  },
} satisfies { user: CurrentUser };

export const JOAO = {
  user: {
    id: '6f1c2b8e-0000-4000-8000-000000000002',
    name: 'João Lima',
    email: 'joao@example.com',
    createdAt: '2026-11-11T12:00:00.000Z',
    roles: ['USER', 'INSPECTOR'],
    emailVerified: true,
  },
} satisfies { user: CurrentUser };

export type Listing = Schemas['ListingResponseDto'];
export type ListingsPage = Schemas['PaginatedListingsResponseDto'];

export function errorBody(
  statusCode: number,
  code: Schemas['ErrorCode'],
  message: string,
): ErrorResponse {
  return {
    statusCode,
    code,
    error: 'Erro',
    message,
    path: '/x',
    timestamp: '2026-11-10T12:00:00.000Z',
  };
}

/** Corpo do LoginResponseDto (o user do login não tem roles). */
export function loginResponse(account: { user: CurrentUser }): LoginResponse {
  const { id, name, email, createdAt } = account.user;
  return { user: { id, name, email, createdAt } };
}

/** O 401 de uma rota autenticada chamada sem sessão. */
function unauthenticated() {
  return HttpResponse.json<ErrorResponse>(
    errorBody(401, 'UNAUTHENTICATED', 'Token inválido'),
    { status: 401 },
  );
}

/**
 * GET /auth/me respondendo sempre o mesmo usuário quando há sessão (401 sem
 * ela); conta as chamadas.
 */
export function respondMe(user: CurrentUser) {
  let calls = 0;
  const handler = http.get<never, never, CurrentUser | ErrorResponse>(
    `${API_URL}/auth/me`,
    () => {
      calls += 1;
      if (serverSession.get() === null) return unauthenticated();
      return HttpResponse.json(user);
    },
  );
  return { handler, calls: () => calls };
}

/** GET /auth/me que responde o usuário da sessão; 401 sem sessão. */
export function meBySession() {
  return http.get<never, never, CurrentUser | ErrorResponse>(
    `${API_URL}/auth/me`,
    () => {
      const user = serverSession.get();
      return user === null ? unauthenticated() : HttpResponse.json(user);
    },
  );
}

type LogoutRespond = () => Response | undefined | Promise<Response | undefined>;

/**
 * POST /auth/logout; guarda o Authorization de cada requisição. Sem `respond`,
 * responde 204 e encerra a sessão. `respond` pode devolver uma Response pronta
 * (erro), que mantém a sessão, `undefined` para o 204, ou esperar.
 */
export function respondLogout(respond: LogoutRespond = () => undefined) {
  const requests: { authorization: string | null }[] = [];
  const handler = http.post<never, never, ErrorResponse | null>(
    `${API_URL}/auth/logout`,
    async ({ request }) => {
      requests.push({ authorization: request.headers.get('Authorization') });
      const result = await respond();
      if (result) return result;
      serverSession.end();
      return new HttpResponse(null, { status: 204 });
    },
  );
  return { handler, requests };
}

/**
 * POST /auth/login que aceita as contas dadas (pelo e-mail) e abre a sessão
 * no servidor simulado.
 */
export function loginByEmail(...accounts: { user: CurrentUser }[]) {
  return http.post<never, LoginBody, LoginResponse | ErrorResponse>(
    `${API_URL}/auth/login`,
    async ({ request }) => {
      const body = await request.json();
      const account = accounts.find((a) => a.user.email === body.email);
      if (!account) {
        return HttpResponse.json(
          errorBody(401, 'INVALID_CREDENTIALS', 'E-mail ou senha inválidos'),
          { status: 401 },
        );
      }
      serverSession.start(account.user);
      return HttpResponse.json(loginResponse(account));
    },
  );
}

/** Anúncio do contrato; o `overrides` troca só os campos do teste. */
export function listing(overrides: Partial<Listing> = {}): Listing {
  return {
    id: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
    sellerName: 'Carlos Vendedor',
    title: 'Honda Civic EXL 2.0',
    description: 'Único dono, revisões na concessionária.',
    priceCents: 9890000,
    city: 'Boituva',
    state: 'SP',
    vehicle: {
      brand: 'Honda',
      model: 'Civic',
      year: 2019,
      mileageKm: 54000,
      fuel: 'FLEX',
      transmission: 'AUTOMATIC',
    },
    createdAt: '2026-12-01T12:00:00.000Z',
    photos: [],
    ...overrides,
  };
}

/** Corpo do PaginatedListingsResponseDto. */
export function listingsPage(
  items: Listing[],
  total: number,
  page = 1,
  limit = 12,
): ListingsPage {
  return { items, total, page, limit };
}

/** Parâmetros e Authorization de uma requisição ao GET /listings. */
export interface ListingsRequest {
  city: string | null;
  state: string | null;
  page: string | null;
  limit: string | null;
  authorization: string | null;
}

/**
 * GET /listings; guarda os parâmetros e o Authorization de cada requisição.
 * `respond` é a página devolvida, ou uma função que decide por requisição e
 * pode devolver uma Response pronta (erro, HttpResponse.error()) ou esperar
 * (delay).
 */
export function respondListings(
  respond:
    | ListingsPage
    | ((
        request: ListingsRequest,
      ) => ListingsPage | Response | Promise<ListingsPage | Response>),
) {
  const requests: ListingsRequest[] = [];
  const handler = http.get<never, never, ListingsPage | ErrorResponse>(
    `${API_URL}/listings`,
    async ({ request }) => {
      const { searchParams } = new URL(request.url);
      const received: ListingsRequest = {
        city: searchParams.get('city'),
        state: searchParams.get('state'),
        page: searchParams.get('page'),
        limit: searchParams.get('limit'),
        authorization: request.headers.get('Authorization'),
      };
      requests.push(received);
      const result =
        typeof respond === 'function' ? await respond(received) : respond;
      return result instanceof Response ? result : HttpResponse.json(result);
    },
  );
  return { handler, requests };
}

/** Id e Authorization de uma requisição ao GET /listings/{id}. */
export interface ListingRequest {
  id: string;
  authorization: string | null;
}

/**
 * GET /listings/{id}; guarda o id e o Authorization de cada requisição.
 * `respond` é o anúncio devolvido, ou uma função que decide por requisição e
 * pode devolver uma Response pronta (erro, HttpResponse.error()) ou esperar
 * (delay).
 */
export function respondListing(
  respond:
    | Listing
    | ((
        request: ListingRequest,
      ) => Listing | Response | Promise<Listing | Response>),
) {
  const requests: ListingRequest[] = [];
  const handler = http.get<{ id: string }, never, Listing | ErrorResponse>(
    `${API_URL}/listings/:id`,
    async ({ params, request }) => {
      const received: ListingRequest = {
        id: params.id,
        authorization: request.headers.get('Authorization'),
      };
      requests.push(received);
      const result =
        typeof respond === 'function' ? await respond(received) : respond;
      return result instanceof Response ? result : HttpResponse.json(result);
    },
  );
  return { handler, requests };
}

export type MyListing = Schemas['MyListingResponseDto'];
export type MyListingsPage = Schemas['PaginatedMyListingsResponseDto'];
export type CreateListingBody = Schemas['CreateListingDto'];

/** Anúncio do próprio usuário; o `overrides` troca só os campos do teste. */
export function myListing(overrides: Partial<MyListing> = {}): MyListing {
  return { ...listing(), status: 'ACTIVE', ...overrides };
}

/** Corpo do PaginatedMyListingsResponseDto. */
export function myListingsPage(
  items: MyListing[],
  total = items.length,
  page = 1,
  limit = 50,
): MyListingsPage {
  return { items, total, page, limit };
}

/** Parâmetros e Authorization de uma requisição ao GET /listings/mine. */
export interface MyListingsRequest {
  page: string | null;
  limit: string | null;
  authorization: string | null;
}

/**
 * GET /listings/mine; guarda os parâmetros e o Authorization de cada
 * requisição. `respond` é a página devolvida, ou uma função que decide por
 * requisição e pode devolver uma Response pronta (erro) ou esperar (delay).
 */
export function respondMyListings(
  respond:
    | MyListingsPage
    | ((
        request: MyListingsRequest,
      ) => MyListingsPage | Response | Promise<MyListingsPage | Response>),
) {
  const requests: MyListingsRequest[] = [];
  const handler = http.get<never, never, MyListingsPage | ErrorResponse>(
    `${API_URL}/listings/mine`,
    async ({ request }) => {
      const { searchParams } = new URL(request.url);
      const received: MyListingsRequest = {
        page: searchParams.get('page'),
        limit: searchParams.get('limit'),
        authorization: request.headers.get('Authorization'),
      };
      requests.push(received);
      const result =
        typeof respond === 'function' ? await respond(received) : respond;
      return result instanceof Response ? result : HttpResponse.json(result);
    },
  );
  return { handler, requests };
}

/** Corpo e Authorization de uma requisição ao POST /listings. */
export interface CreateListingRequest {
  body: CreateListingBody;
  authorization: string | null;
}

/**
 * POST /listings; guarda o corpo e o Authorization de cada requisição.
 * `respond` é o anúncio criado (201), ou uma função que decide por requisição
 * e pode devolver uma Response pronta (erro) ou esperar (delay).
 */
export function respondCreateListing(
  respond:
    | MyListing
    | ((
        request: CreateListingRequest,
      ) => MyListing | Response | Promise<MyListing | Response>),
) {
  const requests: CreateListingRequest[] = [];
  const handler = http.post<
    never,
    CreateListingBody,
    MyListing | ErrorResponse
  >(`${API_URL}/listings`, async ({ request }) => {
    const received: CreateListingRequest = {
      body: await request.json(),
      authorization: request.headers.get('Authorization'),
    };
    requests.push(received);
    const result =
      typeof respond === 'function' ? await respond(received) : respond;
    return result instanceof Response
      ? result
      : HttpResponse.json(result, { status: 201 });
  });
  return { handler, requests };
}

export type UpdateListingBody = Schemas['UpdateListingDto'];

/**
 * GET /listings/mine/{id}; guarda o id e o Authorization de cada requisição.
 * `respond` é o anúncio devolvido, ou uma função que decide por requisição e
 * pode devolver uma Response pronta (erro) ou esperar (delay).
 */
export function respondMyListing(
  respond:
    | MyListing
    | ((
        request: ListingRequest,
      ) => MyListing | Response | Promise<MyListing | Response>),
) {
  const requests: ListingRequest[] = [];
  const handler = http.get<{ id: string }, never, MyListing | ErrorResponse>(
    `${API_URL}/listings/mine/:id`,
    async ({ params, request }) => {
      const received: ListingRequest = {
        id: params.id,
        authorization: request.headers.get('Authorization'),
      };
      requests.push(received);
      const result =
        typeof respond === 'function' ? await respond(received) : respond;
      return result instanceof Response ? result : HttpResponse.json(result);
    },
  );
  return { handler, requests };
}

/** Id, corpo e Authorization de uma requisição ao PATCH /listings/{id}. */
export interface UpdateListingRequest {
  id: string;
  body: UpdateListingBody;
  authorization: string | null;
}

/**
 * PATCH /listings/{id}; guarda o id, o corpo e o Authorization de cada
 * requisição. `respond` é o anúncio salvo (200), ou uma função que decide por
 * requisição e pode devolver uma Response pronta (erro) ou esperar (delay).
 */
export function respondUpdateListing(
  respond:
    | MyListing
    | ((
        request: UpdateListingRequest,
      ) => MyListing | Response | Promise<MyListing | Response>),
) {
  const requests: UpdateListingRequest[] = [];
  const handler = http.patch<
    { id: string },
    UpdateListingBody,
    MyListing | ErrorResponse
  >(`${API_URL}/listings/:id`, async ({ params, request }) => {
    const received: UpdateListingRequest = {
      id: params.id,
      body: await request.json(),
      authorization: request.headers.get('Authorization'),
    };
    requests.push(received);
    const result =
      typeof respond === 'function' ? await respond(received) : respond;
    return result instanceof Response ? result : HttpResponse.json(result);
  });
  return { handler, requests };
}

type ListingActionRespond =
  | MyListing
  | ((
      request: ListingRequest,
    ) => MyListing | Response | Promise<MyListing | Response>);

/**
 * POST /listings/{id}/pause, /activate ou /mark-sold; guarda o id e o
 * Authorization de cada requisição. `respond` é o anúncio devolvido (200), ou
 * uma função que decide por requisição e pode devolver uma Response pronta
 * (erro) ou esperar (delay).
 */
function respondListingAction(
  route: 'pause' | 'activate' | 'mark-sold',
  respond: ListingActionRespond,
) {
  const requests: ListingRequest[] = [];
  const handler = http.post<{ id: string }, never, MyListing | ErrorResponse>(
    `${API_URL}/listings/:id/${route}`,
    async ({ params, request }) => {
      const received: ListingRequest = {
        id: params.id,
        authorization: request.headers.get('Authorization'),
      };
      requests.push(received);
      const result =
        typeof respond === 'function' ? await respond(received) : respond;
      return result instanceof Response ? result : HttpResponse.json(result);
    },
  );
  return { handler, requests };
}

/** POST /listings/{id}/pause (ACTIVE → PAUSED). */
export function respondPauseListing(respond: ListingActionRespond) {
  return respondListingAction('pause', respond);
}

/** POST /listings/{id}/activate (PAUSED → ACTIVE). */
export function respondActivateListing(respond: ListingActionRespond) {
  return respondListingAction('activate', respond);
}

/** POST /listings/{id}/mark-sold (ACTIVE ou PAUSED → SOLD). */
export function respondMarkListingSold(respond: ListingActionRespond) {
  return respondListingAction('mark-sold', respond);
}

/**
 * DELETE /listings/{id} (arquivar); guarda o id e o Authorization de cada
 * requisição. Sem `respond`, responde 204; `respond` pode devolver uma
 * Response pronta (erro), `undefined` para o 204, ou esperar (delay).
 */
export function respondArchiveListing(
  respond: (
    request: ListingRequest,
  ) => Response | undefined | Promise<Response | undefined> = () => undefined,
) {
  const requests: ListingRequest[] = [];
  const handler = http.delete<{ id: string }, never, ErrorResponse | null>(
    `${API_URL}/listings/:id`,
    async ({ params, request }) => {
      const received: ListingRequest = {
        id: params.id,
        authorization: request.headers.get('Authorization'),
      };
      requests.push(received);
      const result = await respond(received);
      return result ?? new HttpResponse(null, { status: 204 });
    },
  );
  return { handler, requests };
}

export type ListingPhoto = Schemas['ListingPhotoResponseDto'];

/** A foto `n` de um anúncio, com URLs de outra origem, como as do back. */
export function photo(n: number): ListingPhoto {
  const id = `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
  return {
    id,
    width: 1600,
    height: 1200,
    cardUrl: `http://localhost:3000/photos/${id}/card`,
    fullUrl: `http://localhost:3000/photos/${id}/full`,
  };
}

/**
 * O que chegou num POST /listings/{id}/photos. O nome do arquivo chega "blob":
 * os testes identificam cada um pelo tamanho ou pelo tipo.
 */
export interface UploadPhotoRequest {
  id: string;
  size: number;
  type: string;
  fields: string[];
  contentType: string | null;
  authorization: string | null;
}

/**
 * POST /listings/{id}/photos; `respond` é o anúncio devolvido (201), ou uma
 * Response pronta (erro).
 */
export function respondUploadPhoto(
  respond: (
    request: UploadPhotoRequest,
  ) => MyListing | Response | Promise<MyListing | Response>,
) {
  const requests: UploadPhotoRequest[] = [];
  const handler = http.post<{ id: string }>(
    `${API_URL}/listings/:id/photos`,
    async ({ params, request }) => {
      const form = await request.formData();
      const file = form.get('file') as File;
      const received: UploadPhotoRequest = {
        id: params.id,
        size: file.size,
        type: file.type,
        fields: [...form.keys()],
        contentType: request.headers.get('Content-Type'),
        authorization: request.headers.get('Authorization'),
      };
      requests.push(received);
      const result = await respond(received);
      return result instanceof Response
        ? result
        : HttpResponse.json(result, { status: 201 });
    },
  );
  return { handler, requests };
}

/** PUT /listings/{id}/photos/order; guarda os ids de cada requisição. */
export function respondReorderPhotos(
  respond: (
    photoIds: string[],
  ) => Response | MyListing | Promise<Response | MyListing>,
) {
  const requests: string[][] = [];
  const handler = http.put<{ id: string }, Schemas['ReorderListingPhotosDto']>(
    `${API_URL}/listings/:id/photos/order`,
    async ({ request }) => {
      const { photoIds } = await request.json();
      requests.push(photoIds);
      const result = await respond(photoIds);
      return result instanceof Response ? result : HttpResponse.json(result);
    },
  );
  return { handler, requests };
}

/**
 * DELETE /listings/{id}/photos/{photoId}; guarda o id da foto de cada
 * requisição. `undefined` responde 204.
 */
export function respondDeletePhoto(
  respond: (
    photoId: string,
  ) => Response | undefined | Promise<Response | undefined> = () => undefined,
) {
  const requests: string[] = [];
  const handler = http.delete<{ id: string; photoId: string }>(
    `${API_URL}/listings/:id/photos/:photoId`,
    async ({ params }) => {
      requests.push(params.photoId);
      const result = await respond(params.photoId);
      return result ?? new HttpResponse(null, { status: 204 });
    },
  );
  return { handler, requests };
}

export type ConfirmEmailBody = Schemas['ConfirmEmailVerificationDto'];
export type RequestPasswordResetBody = Schemas['RequestPasswordResetDto'];
export type ResetPasswordBody = Schemas['ResetPasswordDto'];

type NoContentRespond = () =>
  Response | undefined | Promise<Response | undefined>;

/**
 * POST que responde 204 e guarda o corpo de cada requisição (null sem corpo).
 * `respond` pode devolver uma Response pronta (erro), `undefined` para o 204,
 * ou esperar.
 */
function respondNoContent<Body extends Record<string, string> | null>(
  path: keyof paths,
  respond: NoContentRespond,
) {
  const requests: Body[] = [];
  const handler = http.post<never, Body, ErrorResponse | null>(
    `${API_URL}${path}`,
    async ({ request }) => {
      const text = await request.text();
      requests.push((text === '' ? null : JSON.parse(text)) as Body);
      const result = await respond();
      return result ?? new HttpResponse(null, { status: 204 });
    },
  );
  return { handler, requests };
}

/** POST /auth/email-verification/confirm. */
export function respondConfirmEmail(
  respond: NoContentRespond = () => undefined,
) {
  return respondNoContent<ConfirmEmailBody>(
    '/auth/email-verification/confirm',
    respond,
  );
}

/** POST /auth/email-verification/request. */
export function respondRequestVerification(
  respond: NoContentRespond = () => undefined,
) {
  return respondNoContent<null>('/auth/email-verification/request', respond);
}

/** POST /auth/password-reset/request. */
export function respondRequestPasswordReset(
  respond: NoContentRespond = () => undefined,
) {
  return respondNoContent<RequestPasswordResetBody>(
    '/auth/password-reset/request',
    respond,
  );
}

/** POST /auth/password-reset/confirm. */
export function respondResetPassword(
  respond: NoContentRespond = () => undefined,
) {
  return respondNoContent<ResetPasswordBody>(
    '/auth/password-reset/confirm',
    respond,
  );
}

/**
 * POST /auth/register que cria sempre a mesma conta (201, sem token); guarda
 * o corpo e o Authorization de cada requisição.
 */
export function respondRegister(account: { user: CurrentUser }) {
  const requests: { body: RegisterBody; authorization: string | null }[] = [];
  const handler = http.post<never, RegisterBody, UserResponse>(
    `${API_URL}/auth/register`,
    async ({ request }) => {
      requests.push({
        body: await request.json(),
        authorization: request.headers.get('Authorization'),
      });
      const { id, name, email, createdAt } = account.user;
      return HttpResponse.json({ id, name, email, createdAt }, { status: 201 });
    },
  );
  return { handler, requests };
}

export type Inspector = Schemas['InspectorResponseDto'];
export type InspectorsPage = Schemas['PaginatedInspectorsResponseDto'];
export type SlotsResponse = Schemas['AvailableSlotsResponseDto'];
export type Appointment = Schemas['BuyerAppointmentResponseDto'];
export type CreateAppointmentBody = Schemas['CreateAppointmentDto'];

/** Avaliador do contrato; o `overrides` troca só os campos do teste. */
export function inspector(overrides: Partial<Inspector> = {}): Inspector {
  return {
    id: '3b241101-e2bb-4255-8caf-4136c566a962',
    name: 'Ana Lima',
    bio: 'Mecânica há 15 anos.',
    specialties: ['ENGINE'],
    city: 'Boituva',
    state: 'SP',
    neighborhood: 'Centro',
    serviceRadiusKm: 0,
    basePriceCents: 12000,
    verified: true,
    ...overrides,
  };
}

/** Corpo do PaginatedInspectorsResponseDto. */
export function inspectorsPage(
  items: Inspector[],
  total = items.length,
  page = 1,
  limit = 50,
): InspectorsPage {
  return { items, total, page, limit };
}

/**
 * Corpo do AvailableSlotsResponseDto com um horário de uma hora para cada
 * início em ISO UTC dado.
 */
export function slotsResponse(
  startsAt: string[],
  timeZone = 'America/Sao_Paulo',
): SlotsResponse {
  return {
    timeZone,
    from: '2030-01-15',
    to: '2030-01-28',
    slots: startsAt.map((start) => ({
      startsAt: start,
      endsAt: new Date(new Date(start).getTime() + 3_600_000).toISOString(),
    })),
  };
}

/** Pedido criado (201) do contrato; o `overrides` troca só os campos do teste. */
export function buyerAppointment(
  overrides: Partial<Appointment> = {},
): Appointment {
  return {
    id: '5d1f8a52-6c0e-4f6b-9a39-0f4d7c1e2b11',
    status: 'AWAITING_SELLER',
    listing: {
      id: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
      title: 'Honda Civic EXL 2.0',
      city: 'Boituva',
      state: 'SP',
    },
    inspector: {
      profileId: '3b241101-e2bb-4255-8caf-4136c566a962',
      name: 'Ana Lima',
    },
    buyer: { name: 'Maria Souza' },
    seller: { name: 'Carlos Vendedor' },
    startsAt: '2030-01-15T17:00:00.000Z',
    endsAt: '2030-01-15T18:00:00.000Z',
    expiresAt: '2030-01-17T12:00:00.000Z',
    meetingAddress: null,
    meetingArea: null,
    endedBy: null,
    availableActions: ['CANCEL'],
    createdAt: '2030-01-14T12:00:00.000Z',
    myRole: 'BUYER',
    priceCents: 12000,
    ...overrides,
  };
}

export type SellerAppointment = Schemas['SellerAppointmentResponseDto'];

/** Pedido visto pelo vendedor (sem priceCents); o `overrides` troca campos. */
export function sellerAppointment(
  overrides: Partial<SellerAppointment> = {},
): SellerAppointment {
  return {
    id: '8a2f4c10-1b7d-4e2a-9c55-2d6b3f9e7a41',
    status: 'AWAITING_SELLER',
    listing: {
      id: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
      title: 'Honda Civic EXL 2.0',
      city: 'Boituva',
      state: 'SP',
    },
    inspector: {
      profileId: '3b241101-e2bb-4255-8caf-4136c566a962',
      name: 'Ana Lima',
    },
    buyer: { name: 'Maria Souza' },
    seller: { name: 'Carlos Vendedor' },
    startsAt: '2030-01-15T17:00:00.000Z',
    endsAt: '2030-01-15T18:00:00.000Z',
    expiresAt: '2030-01-10T12:00:00.000Z',
    meetingAddress: null,
    meetingArea: null,
    endedBy: null,
    availableActions: ['SELLER_ACCEPT', 'SELLER_DECLINE'],
    createdAt: '2030-01-09T12:00:00.000Z',
    myRole: 'SELLER',
    ...overrides,
  };
}

type SellerAnswer = SellerAppointment | Response;

/**
 * POST /appointments/{id}/seller-accept, seller-decline ou cancel pelo
 * vendedor; guarda o id, o corpo e o Authorization de cada requisição.
 * `respond` é o pedido devolvido (200), ou uma função que decide por
 * requisição e pode devolver uma Response pronta (erro) ou esperar (delay).
 */
export function respondSellerAction(
  action: 'seller-accept' | 'seller-decline' | 'cancel',
  respond:
    | SellerAppointment
    | ((request: CancelRequest) => SellerAnswer | Promise<SellerAnswer>),
) {
  const requests: CancelRequest[] = [];
  const handler = http.post<
    { id: string },
    never,
    SellerAppointment | ErrorResponse
  >(`${API_URL}/appointments/:id/${action}`, async ({ params, request }) => {
    const received: CancelRequest = {
      id: params.id,
      body: await request.text(),
      authorization: request.headers.get('Authorization'),
    };
    requests.push(received);
    const result =
      typeof respond === 'function' ? await respond(received) : respond;
    return result instanceof Response ? result : HttpResponse.json(result);
  });
  return { handler, requests };
}

export type InspectorAppointment = Schemas['InspectorAppointmentResponseDto'];

/**
 * Pedido visto pelo avaliador, com preço, comissão e repasse; o `overrides`
 * troca campos.
 */
export function inspectorAppointment(
  overrides: Partial<InspectorAppointment> = {},
): InspectorAppointment {
  return {
    id: '2c9b7d31-4a5e-4c8f-8b12-9e0a6d5f3c74',
    status: 'REQUESTED',
    listing: {
      id: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
      title: 'Honda Civic EXL 2.0',
      city: 'Boituva',
      state: 'SP',
    },
    inspector: {
      profileId: '3b241101-e2bb-4255-8caf-4136c566a962',
      name: 'João Lima',
    },
    buyer: { name: 'Maria Souza' },
    seller: { name: 'Carlos Vendedor' },
    startsAt: '2030-01-15T17:00:00.000Z',
    endsAt: '2030-01-15T18:00:00.000Z',
    expiresAt: '2030-01-10T12:00:00.000Z',
    meetingAddress: null,
    meetingArea: null,
    endedBy: null,
    availableActions: ['ACCEPT', 'DECLINE', 'CANCEL'],
    createdAt: '2030-01-09T12:00:00.000Z',
    myRole: 'INSPECTOR',
    priceCents: 15000,
    platformFeeBps: 1000,
    platformFeeCents: 1500,
    inspectorPayoutCents: 13500,
    ...overrides,
  };
}

type InspectorAnswer = InspectorAppointment | Response;

/**
 * POST /appointments/{id}/accept, decline ou cancel pelo avaliador; guarda o
 * id, o corpo e o Authorization de cada requisição. `respond` é o pedido
 * devolvido (200), ou uma função que decide por requisição e pode devolver uma
 * Response pronta (erro) ou esperar (delay).
 */
export function respondInspectorAction(
  action: 'accept' | 'decline' | 'cancel',
  respond:
    | InspectorAppointment
    | ((request: CancelRequest) => InspectorAnswer | Promise<InspectorAnswer>),
) {
  const requests: CancelRequest[] = [];
  const handler = http.post<
    { id: string },
    never,
    InspectorAppointment | ErrorResponse
  >(`${API_URL}/appointments/:id/${action}`, async ({ params, request }) => {
    const received: CancelRequest = {
      id: params.id,
      body: await request.text(),
      authorization: request.headers.get('Authorization'),
    };
    requests.push(received);
    const result =
      typeof respond === 'function' ? await respond(received) : respond;
    return result instanceof Response ? result : HttpResponse.json(result);
  });
  return { handler, requests };
}

export type InspectionReport = Schemas['InspectionReportResponseDto'];

/** Laudo do contrato; o `overrides` troca só os campos do teste. */
export function inspectionReport(
  overrides: Partial<InspectionReport> = {},
): InspectionReport {
  return {
    appointmentId: '2c9b7d31-4a5e-4c8f-8b12-9e0a6d5f3c74',
    items: [
      { item: 'ENGINE', result: 'OK', note: null },
      {
        item: 'BODYWORK_PAINT',
        result: 'ATTENTION',
        note: 'Risco na porta direita.',
      },
      {
        item: 'SUSPENSION_BRAKES',
        result: 'PROBLEM',
        note: 'Pastilhas gastas.',
      },
      { item: 'DOCUMENTS', result: 'OK', note: '' },
    ],
    conclusion: 'Carro em bom estado geral, com ressalvas nos freios.',
    submittedAt: '2030-01-15T19:30:00.000Z',
    ...overrides,
  };
}

/** Parâmetros e Authorization de uma requisição ao GET /inspectors. */
export interface InspectorsRequest {
  city: string | null;
  state: string | null;
  sort: string | null;
  limit: string | null;
  authorization: string | null;
}

/**
 * GET /inspectors; guarda os parâmetros e o Authorization de cada
 * requisição. `respond` é a página devolvida, ou uma função que decide por
 * requisição e pode devolver uma Response pronta (erro) ou esperar (delay).
 */
export function respondInspectors(
  respond:
    | InspectorsPage
    | ((
        request: InspectorsRequest,
      ) => InspectorsPage | Response | Promise<InspectorsPage | Response>),
) {
  const requests: InspectorsRequest[] = [];
  const handler = http.get<never, never, InspectorsPage | ErrorResponse>(
    `${API_URL}/inspectors`,
    async ({ request }) => {
      const { searchParams } = new URL(request.url);
      const received: InspectorsRequest = {
        city: searchParams.get('city'),
        state: searchParams.get('state'),
        sort: searchParams.get('sort'),
        limit: searchParams.get('limit'),
        authorization: request.headers.get('Authorization'),
      };
      requests.push(received);
      const result =
        typeof respond === 'function' ? await respond(received) : respond;
      return result instanceof Response ? result : HttpResponse.json(result);
    },
  );
  return { handler, requests };
}

export type MyInspectorProfile = Schemas['MyInspectorProfileResponseDto'];
export type CreateInspectorProfileBody = Schemas['CreateInspectorProfileDto'];
export type UpdateInspectorProfileBody = Schemas['UpdateInspectorProfileDto'];

/** O próprio perfil de avaliador; o `overrides` troca só os campos do teste. */
export function myInspectorProfile(
  overrides: Partial<MyInspectorProfile> = {},
): MyInspectorProfile {
  return {
    ...inspector({
      name: 'João Lima',
      bio: 'Mecânico há 15 anos, especialista em câmbio.',
      specialties: ['ENGINE', 'BRAKES'],
      city: 'Tatuí',
      basePriceCents: 15000,
      serviceRadiusKm: 30,
      verified: false,
    }),
    address: {
      street: 'Rua das Oficinas',
      number: '123',
      complement: 'Galpão 2',
      neighborhood: 'Centro',
      zipCode: '18270000',
    },
    platformFeeBps: 1000,
    estimatedPayoutCents: 13500,
    ...overrides,
  };
}

/** A resposta fixa, ou uma função que decide por requisição. */
type ProfileRespond<T> = T | (() => T | Response | Promise<T | Response>);

/**
 * GET /inspectors/me, com o Cache-Control no-store do contrato; conta as
 * chamadas. `respond` é o perfil, ou uma função que decide por requisição e
 * pode devolver uma Response pronta (erro) ou esperar (delay).
 */
export function respondMyInspectorProfile(
  respond: ProfileRespond<MyInspectorProfile>,
) {
  let calls = 0;
  const handler = http.get<never, never, MyInspectorProfile | ErrorResponse>(
    `${API_URL}/inspectors/me`,
    async () => {
      calls += 1;
      const result = typeof respond === 'function' ? await respond() : respond;
      return result instanceof Response
        ? result
        : HttpResponse.json(result, {
            headers: { 'Cache-Control': 'no-store' },
          });
    },
  );
  return { handler, calls: () => calls };
}

/**
 * POST /inspectors/me; guarda o corpo de cada requisição. `respond` é o perfil
 * criado (201), ou uma função que pode devolver uma Response pronta (erro) ou
 * esperar (delay).
 */
export function respondCreateInspectorProfile(
  respond: ProfileRespond<Inspector> = inspector(),
) {
  const requests: CreateInspectorProfileBody[] = [];
  const handler = http.post<
    never,
    CreateInspectorProfileBody,
    Inspector | ErrorResponse
  >(`${API_URL}/inspectors/me`, async ({ request }) => {
    requests.push(await request.json());
    const result = typeof respond === 'function' ? await respond() : respond;
    return result instanceof Response
      ? result
      : HttpResponse.json(result, { status: 201 });
  });
  return { handler, requests };
}

/**
 * PATCH /inspectors/me; guarda o corpo de cada requisição. `respond` é o
 * perfil salvo (200), ou uma função que pode devolver uma Response pronta
 * (erro) ou esperar (delay).
 */
export function respondUpdateInspectorProfile(
  respond: ProfileRespond<Inspector> = inspector(),
) {
  const requests: UpdateInspectorProfileBody[] = [];
  const handler = http.patch<
    never,
    UpdateInspectorProfileBody,
    Inspector | ErrorResponse
  >(`${API_URL}/inspectors/me`, async ({ request }) => {
    requests.push(await request.json());
    const result = typeof respond === 'function' ? await respond() : respond;
    return result instanceof Response ? result : HttpResponse.json(result);
  });
  return { handler, requests };
}

/** Id, days e Authorization de uma requisição aos horários livres. */
export interface SlotsRequest {
  id: string;
  days: string | null;
  authorization: string | null;
}

/**
 * GET /inspectors/{id}/available-slots, com o Cache-Control no-store do
 * contrato; guarda o id, o days e o Authorization de cada requisição.
 * `respond` é a resposta, ou uma função que decide por requisição e pode
 * devolver uma Response pronta (erro) ou esperar (delay).
 */
export function respondSlots(
  respond:
    | SlotsResponse
    | ((
        request: SlotsRequest,
      ) => SlotsResponse | Response | Promise<SlotsResponse | Response>),
) {
  const requests: SlotsRequest[] = [];
  const handler = http.get<
    { id: string },
    never,
    SlotsResponse | ErrorResponse
  >(
    `${API_URL}/inspectors/:id/available-slots`,
    async ({ params, request }) => {
      const received: SlotsRequest = {
        id: params.id,
        days: new URL(request.url).searchParams.get('days'),
        authorization: request.headers.get('Authorization'),
      };
      requests.push(received);
      const result =
        typeof respond === 'function' ? await respond(received) : respond;
      return result instanceof Response
        ? result
        : HttpResponse.json(result, {
            headers: { 'Cache-Control': 'no-store' },
          });
    },
  );
  return { handler, requests };
}

export type AppointmentsPage = Schemas['PaginatedAppointmentsResponseDto'];

/** Corpo do PaginatedAppointmentsResponseDto. */
export function appointmentsPage(
  items: AppointmentsPage['items'],
  total = items.length,
  page = 1,
  limit = 50,
): AppointmentsPage {
  return { items, total, page, limit };
}

/** Parâmetros e Authorization de uma requisição ao GET /appointments. */
export interface AppointmentsRequest {
  as: string | null;
  page: string | null;
  limit: string | null;
  status: string | null;
  authorization: string | null;
  // Só existem quando vêm na URL: um pedido sem eles se compara sem as chaves.
  sort?: string;
  startsFrom?: string;
  startsBefore?: string;
}

/**
 * GET /appointments, com o Cache-Control no-store do contrato; guarda os
 * parâmetros e o Authorization de cada requisição. `respond` é a página
 * devolvida, ou uma função que decide por requisição e pode devolver uma
 * Response pronta (erro) ou esperar (delay).
 */
export function respondAppointments(
  respond:
    | AppointmentsPage
    | ((
        request: AppointmentsRequest,
      ) => AppointmentsPage | Response | Promise<AppointmentsPage | Response>),
) {
  const requests: AppointmentsRequest[] = [];
  const handler = http.get<never, never, AppointmentsPage | ErrorResponse>(
    `${API_URL}/appointments`,
    async ({ request }) => {
      const { searchParams } = new URL(request.url);
      const received: AppointmentsRequest = {
        as: searchParams.get('as'),
        page: searchParams.get('page'),
        limit: searchParams.get('limit'),
        status: searchParams.get('status'),
        authorization: request.headers.get('Authorization'),
      };
      for (const name of ['sort', 'startsFrom', 'startsBefore'] as const) {
        const value = searchParams.get(name);
        if (value !== null) received[name] = value;
      }
      requests.push(received);
      const result =
        typeof respond === 'function' ? await respond(received) : respond;
      return result instanceof Response
        ? result
        : HttpResponse.json(result, {
            headers: { 'Cache-Control': 'no-store' },
          });
    },
  );
  return { handler, requests };
}

/** Id, corpo e Authorization de uma requisição ao cancelamento. */
export interface CancelRequest {
  id: string;
  body: string;
  authorization: string | null;
}

/**
 * POST /appointments/{id}/cancel; guarda o id, o corpo e o Authorization de
 * cada requisição. `respond` é o pedido cancelado (200), ou uma função que
 * decide por requisição e pode devolver uma Response pronta (erro) ou esperar
 * (delay).
 */
export function respondCancelAppointment(
  respond:
    | Appointment
    | ((
        request: CancelRequest,
      ) => Appointment | Response | Promise<Appointment | Response>),
) {
  const requests: CancelRequest[] = [];
  const handler = http.post<{ id: string }, never, Appointment | ErrorResponse>(
    `${API_URL}/appointments/:id/cancel`,
    async ({ params, request }) => {
      const received: CancelRequest = {
        id: params.id,
        body: await request.text(),
        authorization: request.headers.get('Authorization'),
      };
      requests.push(received);
      const result =
        typeof respond === 'function' ? await respond(received) : respond;
      return result instanceof Response ? result : HttpResponse.json(result);
    },
  );
  return { handler, requests };
}

/** Corpo e Authorization de uma requisição ao POST /appointments. */
export interface AppointmentRequest {
  body: CreateAppointmentBody;
  authorization: string | null;
}

/**
 * POST /appointments; guarda o corpo e o Authorization de cada requisição.
 * `respond` é o pedido criado (201), ou uma função que decide por requisição
 * e pode devolver uma Response pronta (erro) ou esperar (delay).
 */
export function respondCreateAppointment(
  respond:
    | Appointment
    | ((
        request: AppointmentRequest,
      ) => Appointment | Response | Promise<Appointment | Response>),
) {
  const requests: AppointmentRequest[] = [];
  const handler = http.post<
    never,
    CreateAppointmentBody,
    Appointment | ErrorResponse
  >(`${API_URL}/appointments`, async ({ request }) => {
    const received: AppointmentRequest = {
      body: await request.json(),
      authorization: request.headers.get('Authorization'),
    };
    requests.push(received);
    const result =
      typeof respond === 'function' ? await respond(received) : respond;
    return result instanceof Response
      ? result
      : HttpResponse.json(result, { status: 201 });
  });
  return { handler, requests };
}

/** Conta com a role ADMIN. */
export const ADMINA = {
  user: {
    id: '6f1c2b8e-0000-4000-8000-000000000003',
    name: 'Alice Admin',
    email: 'alice@example.com',
    createdAt: '2026-11-12T12:00:00.000Z',
    roles: ['USER', 'ADMIN'],
    emailVerified: true,
  },
} satisfies { user: CurrentUser };

export type AdminInspector = Schemas['AdminInspectorResponseDto'];
export type AdminInspectorsPage =
  Schemas['PaginatedAdminInspectorsResponseDto'];

/** Perfil visto pelo administrador; o `overrides` troca só os campos do teste. */
export function adminInspector(
  overrides: Partial<AdminInspector> = {},
): AdminInspector {
  return {
    ...inspector({ verified: false }),
    email: 'ana@example.com',
    emailVerified: true,
    address: {
      street: 'Rua das Oficinas',
      number: '123',
      complement: null,
      neighborhood: 'Centro',
      zipCode: '18550000',
    },
    createdAt: '2026-12-01T12:00:00.000Z',
    upcomingAppointments: 0,
    lastChange: null,
    ...overrides,
  };
}

/** Corpo do PaginatedAdminInspectorsResponseDto. */
export function adminInspectorsPage(
  items: AdminInspector[],
  total = items.length,
  page = 1,
  limit = 20,
): AdminInspectorsPage {
  return { items, total, page, limit };
}

/** Parâmetros de uma requisição ao GET /admin/inspectors. */
export interface AdminInspectorsRequest {
  status: string | null;
  page: string | null;
  limit: string | null;
}

/**
 * GET /admin/inspectors, com o Cache-Control no-store do contrato; guarda os
 * parâmetros de cada requisição. `respond` é a página devolvida, ou uma função
 * que decide por requisição e pode devolver uma Response pronta (erro) ou
 * esperar (delay).
 */
export function respondAdminInspectors(
  respond:
    | AdminInspectorsPage
    | ((
        request: AdminInspectorsRequest,
      ) =>
        | AdminInspectorsPage
        | Response
        | Promise<AdminInspectorsPage | Response>),
) {
  const requests: AdminInspectorsRequest[] = [];
  const handler = http.get<never, never, AdminInspectorsPage | ErrorResponse>(
    `${API_URL}/admin/inspectors`,
    async ({ request }) => {
      const { searchParams } = new URL(request.url);
      const received: AdminInspectorsRequest = {
        status: searchParams.get('status'),
        page: searchParams.get('page'),
        limit: searchParams.get('limit'),
      };
      requests.push(received);
      const result =
        typeof respond === 'function' ? await respond(received) : respond;
      return result instanceof Response
        ? result
        : HttpResponse.json(result, {
            headers: { 'Cache-Control': 'no-store' },
          });
    },
  );
  return { handler, requests };
}

/**
 * POST /admin/inspectors/{id}/verify ou /unverify; guarda o id de cada
 * requisição. `respond` decide por id e devolve o perfil (200), ou uma Response
 * pronta (erro); pode esperar.
 */
export function respondAdminAction(
  action: 'verify' | 'unverify',
  respond: (
    id: string,
  ) => AdminInspector | Response | Promise<AdminInspector | Response>,
) {
  const requests: string[] = [];
  const handler = http.post<
    { id: string },
    never,
    AdminInspector | ErrorResponse
  >(`${API_URL}/admin/inspectors/:id/${action}`, async ({ params }) => {
    requests.push(params.id);
    const result = await respond(params.id);
    return result instanceof Response ? result : HttpResponse.json(result);
  });
  return { handler, requests };
}

export type PersonalData = Schemas['PersonalDataResponseDto'];
export type SavePersonalDataBody = Schemas['SavePersonalDataDto'];
export type Phone = Schemas['PhoneResponseDto'];
export type RequestPhoneCodeBody = Schemas['RequestPhoneCodeDto'];
export type ConfirmPhoneBody = Schemas['ConfirmPhoneDto'];

/** A resposta fixa, ou uma função que decide por requisição. */
type AccountRespond<T> = T | (() => T | Response | Promise<T | Response>);

const NO_STORE = { 'Cache-Control': 'no-store' };

/** GET que responde com no-store e conta as chamadas. */
function respondPrivate<T extends PersonalData | Phone>(
  path: keyof paths,
  respond: AccountRespond<T>,
) {
  let calls = 0;
  const handler = http.get(`${API_URL}${path}`, async () => {
    calls += 1;
    const result = typeof respond === 'function' ? await respond() : respond;
    return result instanceof Response
      ? result
      : HttpResponse.json<PersonalData | Phone>(result, { headers: NO_STORE });
  });
  return { handler, calls: () => calls };
}

/** GET /auth/personal-data; sem `respond`, a conta não salvou nada. */
export function respondPersonalData(
  respond: AccountRespond<PersonalData> = { cpfMasked: null, birthDate: null },
) {
  return respondPrivate('/auth/personal-data', respond);
}

/** GET /auth/phone; sem `respond`, não há celular confirmado. */
export function respondPhone(
  respond: AccountRespond<Phone> = { phoneMasked: null },
) {
  return respondPrivate('/auth/phone', respond);
}

/**
 * POST /auth/personal-data; guarda o corpo de cada requisição. `respond` é o
 * que foi salvo (201), ou uma função que pode devolver uma Response pronta
 * (erro) ou esperar (delay).
 */
export function respondSavePersonalData(
  respond: AccountRespond<PersonalData> = {
    cpfMasked: '***.***.***-25',
    birthDate: '1990-05-20',
  },
) {
  const requests: SavePersonalDataBody[] = [];
  const handler = http.post<
    never,
    SavePersonalDataBody,
    PersonalData | ErrorResponse
  >(`${API_URL}/auth/personal-data`, async ({ request }) => {
    requests.push(await request.json());
    const result = typeof respond === 'function' ? await respond() : respond;
    return result instanceof Response
      ? result
      : HttpResponse.json(result, { status: 201, headers: NO_STORE });
  });
  return { handler, requests };
}

/**
 * POST /auth/phone/request; guarda o corpo de cada requisição. `respond` pode
 * devolver uma Response pronta (erro), `undefined` para o 204, ou esperar.
 */
export function respondRequestPhoneCode(
  respond: NoContentRespond = () => undefined,
) {
  return respondNoContent<RequestPhoneCodeBody>('/auth/phone/request', respond);
}

/**
 * POST /auth/phone/confirm; guarda o corpo de cada requisição. `respond` é o
 * celular confirmado (200), ou uma função que pode devolver uma Response pronta
 * (erro) ou esperar (delay).
 */
export function respondConfirmPhone(
  respond: AccountRespond<Phone> = { phoneMasked: '(15) *****-1234' },
) {
  const requests: ConfirmPhoneBody[] = [];
  const handler = http.post<never, ConfirmPhoneBody, Phone | ErrorResponse>(
    `${API_URL}/auth/phone/confirm`,
    async ({ request }) => {
      requests.push(await request.json());
      const result = typeof respond === 'function' ? await respond() : respond;
      return result instanceof Response
        ? result
        : HttpResponse.json(result, { headers: NO_STORE });
    },
  );
  return { handler, requests };
}
