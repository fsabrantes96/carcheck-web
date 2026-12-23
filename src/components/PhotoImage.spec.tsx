import { fireEvent, render, screen } from '@testing-library/react';
import { PhotoImage } from './PhotoImage';

const URL_A = 'http://localhost:3000/photos/a/card';
const URL_B = 'http://localhost:3000/photos/b/card';

/** A imagem da tela, falhando por asserção quando não há. */
function image(container: HTMLElement): HTMLImageElement {
  const img = container.querySelector('img');
  expect(img).not.toBeNull();
  return img!;
}

describe('PhotoImage', () => {
  it('mostra a imagem com a URL da resposta, o alt e loading="lazy"', () => {
    const { container } = render(
      <PhotoImage src={URL_A} alt="Foto 1" className="h-45" />,
    );

    const img = image(container);
    expect(img).toHaveAttribute('src', URL_A);
    expect(img).toHaveAttribute('alt', 'Foto 1');
    expect(img).toHaveAttribute('loading', 'lazy');
    expect(img).toHaveClass('object-cover');
  });

  it('com fit "contain" e loading "eager", mostra a foto inteira e carrega na hora', () => {
    // Por spread: o teste falha pela asserção, e não por erro de tipo, enquanto
    // as props não existem.
    const asked = { fit: 'contain', loading: 'eager' } as const;
    const { container } = render(
      <PhotoImage src={URL_A} alt="Foto 1" className="h-45" {...asked} />,
    );

    const img = image(container);
    expect(img).toHaveClass('object-contain');
    expect(img).not.toHaveClass('object-cover');
    expect(img).toHaveAttribute('loading', 'eager');
  });

  it('sem URL, mostra o ícone de carro no mesmo espaço', () => {
    const { container } = render(
      <PhotoImage src={undefined} alt="" className="h-45" />,
    );

    expect(container.querySelector('svg')).not.toBeNull();
    expect(container.querySelector('img')).toBeNull();
    expect(container.firstChild).toHaveClass('h-45');
  });

  it('quando a imagem não carrega, mostra o ícone no mesmo espaço', () => {
    const { container } = render(
      <PhotoImage src={URL_A} alt="" className="h-45" />,
    );

    fireEvent.error(image(container));

    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('svg')).not.toBeNull();
    expect(container.firstChild).toHaveClass('h-45');
  });

  it('com alt, o ícone da reserva leva o nome da foto', () => {
    const { container } = render(
      <PhotoImage src={URL_A} alt="Foto 1" className="h-45" />,
    );

    fireEvent.error(image(container));

    expect(screen.queryByRole('img', { name: 'Foto 1' })).not.toBeNull();
  });

  it('com alt vazio, a reserva fica escondida do leitor de tela', () => {
    const { container } = render(
      <PhotoImage src={URL_A} alt="" className="h-45" />,
    );

    fireEvent.error(image(container));

    expect(screen.queryByRole('img')).toBeNull();
    expect(container.querySelector('svg')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
  });

  it('quando a URL muda, tenta carregar de novo', () => {
    const { container, rerender } = render(
      <PhotoImage src={URL_A} alt="" className="h-45" />,
    );
    fireEvent.error(image(container));

    rerender(<PhotoImage src={URL_B} alt="" className="h-45" />);

    expect(image(container)).toHaveAttribute('src', URL_B);
  });
});
