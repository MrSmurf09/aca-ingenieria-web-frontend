import { describe, it, expect } from 'vitest';
import { getNavigableModules } from './nav-menu.util';
interface TestNode {
  key: number;
  route: string;
  module: TestNode[];
  children: TestNode[];
}

const node = (key: number, route: string, module: TestNode[] = []): TestNode => ({
  key,
  route,
  module,
  children: module,
});

describe('getNavigableModules', () => {
  it('drops a permission-only workspace with no route and no children', () => {
    const result = getNavigableModules([node(1, '/home'), node(2, '')]);

    expect(result.map(({ key }) => key)).toEqual([1]);
  });

  it('keeps a route-less parent only while one of its children is navigable', () => {
    const result = getNavigableModules([
      node(1, '', [node(2, '/reports'), node(3, '')]),
      node(4, '', [node(5, '')]),
    ]);

    expect(result.map(({ key }) => key)).toEqual([1]);
    expect(result[0]?.module?.map(({ key }) => key)).toEqual([2]);
  });

  it('never mutates the tree it receives', () => {
    const tree = [node(1, '', [node(2, '/reports'), node(3, '')])];

    getNavigableModules(tree);

    expect(tree[0]?.module).toHaveLength(2);
  });
});
