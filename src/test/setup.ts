/// <reference types="@testing-library/jest-dom/vitest" />
import * as matchers from '@testing-library/jest-dom/matchers';
import { waitForIdleQueries } from './pendingQueries';
import { server } from './server';

// Registra os matchers no `expect` global do runner. O
// '@testing-library/jest-dom/vitest' importa o `vitest` por conta própria e,
// no Windows com o drive em minúscula (c:\dev), pega outra instância do
// módulo: os matchers somem ("Invalid Chai property").
expect.extend(matchers);

// O jsdom não implementa window.scrollTo (o ScrollRestoration do React Router
// o chama a cada navegação) e avisa "Not implemented" no console. Função
// vazia comum; os testes de rolagem trocam por vi.spyOn(window, 'scrollTo').
// Os specs com `@vitest-environment node` não têm window.
if (typeof window !== 'undefined') {
  window.scrollTo = () => {};
}

// Requisição sem handler é erro: nenhum teste chega à rede de verdade.
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => server.resetHandlers());
// Registrado depois, roda antes do resetHandlers (os afterEach rodam em
// ordem inversa): as buscas do teste terminam com os handlers dele.
afterEach(waitForIdleQueries);
afterAll(() => server.close());
