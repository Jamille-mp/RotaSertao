// @vitest-environment jsdom

import { createRoot } from 'react-dom/client';
import { act } from 'react-dom/test-utils';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../lib/api.js';
import { LoginPage } from './LoginPage.jsx';

vi.mock('../lib/api.js', () => ({ api: { post: vi.fn() }, storeSession: vi.fn() }));

describe('LoginPage', () => {
  let container;
  let root;

  beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
    vi.unstubAllGlobals();
    vi.resetAllMocks();
  });

  it.each([
    [{ code: 'ECONNABORTED' }, 'O servidor demorou para responder.'],
    [
      { response: { status: 401, data: { message: 'Credenciais inválidas.' } } },
      'Credenciais inválidas.',
    ],
    [{ response: { status: 503 } }, 'Não foi possível conectar ao servidor.'],
  ])('apresenta a causa da falha de login: %s', async (error, message) => {
    api.post.mockRejectedValueOnce(error);
    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={['/login']}>
          <LoginPage />
        </MemoryRouter>,
      );
    });

    await act(async () => {
      container
        .querySelector('form')
        .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });

    expect(api.post).toHaveBeenCalledExactlyOnceWith(
      '/auth/login',
      expect.objectContaining({ identifier: '', password: '' }),
      { timeout: 65_000 },
    );
    expect(container.querySelector('[role="alert"]').textContent).toContain(message);
  });
});
