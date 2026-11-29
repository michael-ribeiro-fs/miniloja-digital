import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import StatusBadge from './StatusBadge';

describe('StatusBadge', () => {
  it.each([
    ['pending', 'Aguardando pagamento'],
    ['paid', 'Pagamento confirmado'],
    ['failed', 'Pagamento recusado'],
    ['expired', 'Pix expirado. Gere um novo'],
  ])('traduz o status %s', (status, text) => {
    const html = renderToStaticMarkup(<StatusBadge status={status} />);

    expect(html).toContain(text);
    expect(html).toContain(`status-badge_${status}`);
  });

  it('anuncia a mudança de status para leitores de tela', () => {
    const html = renderToStaticMarkup(<StatusBadge status="paid" />);

    expect(html).toContain('role="status"');
  });

  it('usa o valor cru quando o status não tem tradução', () => {
    const html = renderToStaticMarkup(<StatusBadge status="desconhecido" />);

    expect(html).toContain('desconhecido');
  });
});
