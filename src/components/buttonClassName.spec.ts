// @vitest-environment node
import {
  buttonClassName,
  type ButtonSize,
  type ButtonVariant,
} from './buttonClassName';

const VARIANTS: ButtonVariant[] = ['primary', 'secondary'];
const SIZES: ButtonSize[] = ['md', 'sm', 'compact'];
const SHARED = [
  'disabled:opacity-60',
  'focus-visible:outline-2',
  'focus-visible:outline-offset-2',
  'focus-visible:outline-primary',
];

describe('buttonClassName', () => {
  it.each(
    VARIANTS.flatMap((variant) =>
      SIZES.map((size) => [variant, size] as const),
    ),
  )(
    'no %s %s, tem as classes de desabilitado e de foco, cada uma separada',
    (variant, size) => {
      const classes = buttonClassName(variant, size).split(' ');

      expect(classes).toEqual(expect.arrayContaining(SHARED));
    },
  );
});
