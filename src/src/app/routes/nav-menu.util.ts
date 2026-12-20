// Only the fields the filter reads, so app/ does not import a feature's types (dependency rule, app/README.md).
interface NavNode<T> {
  route?: string;
  module?: T[];
  children?: T[];
}

// The permission tree also carries workspaces that only gate endpoints (e.g. PERMISSIONS_ADMINISTRATION, route "")
// and group-only parents. Only what can be navigated to belongs in the menu: a node with a route, or a parent with
// at least one navigable child. The permission tree itself stays intact, so route guards still see every key.
export function getNavigableModules<T extends NavNode<T>>(items: T[]): T[] {
  return items.flatMap((item) => {
    const children = getNavigableModules(item.module ?? []);
    if (!item.route && children.length === 0) return [];
    return [{ ...item, module: children, children }];
  });
}
