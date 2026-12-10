import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { App } from './App.jsx';

describe('App', () => {
  it('renderiza a tela de acesso', () => {
    const html = renderToString(
      <MemoryRouter initialEntries={['/login']}>
        <App />
      </MemoryRouter>,
    );
    expect(html).toContain('Acesse sua conta');
    expect(html).toContain('Rota');
  });
});
