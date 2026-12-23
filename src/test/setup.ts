/// <reference types="@testing-library/jest-dom/vitest" />
import { configure } from '@testing-library/dom';
import * as matchers from '@testing-library/jest-dom/matchers';
import { waitForIdleQueries } from './pendingQueries';
import { server } from './server';
import { serverSession } from './serverSession';

// Registra os matchers no `expect` global do runner. O
// '@testing-library/jest-dom/vitest' importa o `vitest` por conta própria e,
// no Windows com o drive em minúscula (c:\dev), pega outra instância do
// módulo: os matchers somem ("Invalid Chai property").
expect.extend(matchers);

// Com a máquina ocupada, a tela passava de 1 s (o padrão) em "Carregando…" e
// o teste falhava. 3 s ainda cabe no testTimeout de 5 s do Vitest.
configure({ asyncUtilTimeout: 3000 });

// O jsdom não implementa window.scrollTo (o ScrollRestoration do React Router
// o chama a cada navegação) e avisa "Not implemented" no console. Função
// vazia comum; os testes de rolagem trocam por vi.spyOn(window, 'scrollTo').
// Os specs com `@vitest-environment node` não têm window.
if (typeof window !== 'undefined') {
  window.scrollTo = () => {};
}

// Requisição sem handler é erro: nenhum teste chega à rede de verdade.
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
beforeEach(() => serverSession.end());
afterEach(() => server.resetHandlers());
// Registrado depois, roda antes do resetHandlers (os afterEach rodam em
// ordem inversa): as buscas do teste terminam com os handlers dele.
afterEach(waitForIdleQueries);
afterAll(() => server.close());
