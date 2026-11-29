import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import Message from './Message';

describe('Message', () => {
  it('renderiza o conteúdo recebido', () => {
    const html = renderToStaticMarkup(<Message>Carregando produtos...</Message>);

    expect(html).toContain('Carregando produtos...');
    expect(html).not.toContain('message_error');
  });

  it('aplica o modificador de erro quando solicitado', () => {
    const html = renderToStaticMarkup(<Message error>Falhou</Message>);

    expect(html).toContain('message_error');
    expect(html).toContain('Falhou');
  });
});
