import { getConfig } from '@testing-library/react';

describe('setup dos testes', () => {
  it('dá 3 segundos às esperas da Testing Library', () => {
    expect(getConfig().asyncUtilTimeout).toBe(3000);
  });
});
