import { render, screen } from '@testing-library/react';
import { TextField } from './TextField';

describe('TextField', () => {
  it('com erro, deixa o campo inválido e descrito pela mensagem de erro', () => {
    render(
      <TextField
        id="email"
        label="E-mail"
        help="Use o e-mail do cadastro"
        error="E-mail inválido"
      />,
    );

    const input = screen.getByLabelText('E-mail');
    expect(input).toBeInvalid();
    expect(input).toHaveAccessibleDescription('E-mail inválido');
  });

  it('sem erro, não deixa o campo inválido e o descreve pela ajuda', () => {
    render(
      <TextField id="email" label="E-mail" help="Use o e-mail do cadastro" />,
    );

    const input = screen.getByLabelText('E-mail');
    expect(input).not.toBeInvalid();
    expect(input).toHaveAccessibleDescription('Use o e-mail do cadastro');
  });

  it('com ajuda e erro juntos, mostra só o erro', () => {
    render(
      <TextField
        id="email"
        label="E-mail"
        help="Use o e-mail do cadastro"
        error="E-mail inválido"
      />,
    );

    expect(screen.getByText('E-mail inválido')).toBeInTheDocument();
    expect(
      screen.queryByText('Use o e-mail do cadastro'),
    ).not.toBeInTheDocument();
  });
});
