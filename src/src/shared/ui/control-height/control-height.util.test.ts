import { describe, it, expect } from 'vitest';
import { controlClassName } from './control-height.util';

describe('controlClassName', () => {
  it('adds the height modifier after the component and consumer classes', () => {
    expect(controlClassName('lg', 'input-main', 'login__field')).toBe(
      'input-main login__field control-height control-height--lg'
    );
  });

  it('keeps only the classes it gets when there is no height', () => {
    expect(controlClassName(undefined, 'select-main', undefined)).toBe('select-main');
  });

  it('returns an empty class list when there is nothing to apply', () => {
    expect(controlClassName(undefined)).toBe('');
  });
});
