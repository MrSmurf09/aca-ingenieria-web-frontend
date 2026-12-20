const storage = window.localStorage;

function remove(key: string): void {
  storage.removeItem(key);
}

function set<T = unknown>(key: string, value: T): void {
  storage.setItem(key, JSON.stringify(value));
}

function get<T = unknown>(key: string, isParseValue = false): T | string | null {
  const value = storage.getItem(key);

  if (!value) return null;

  return isParseValue ? (JSON.parse(value) as T) : value;
}

export const LocalStorageInfrastructure = {
  remove,
  set,
  get,
};
