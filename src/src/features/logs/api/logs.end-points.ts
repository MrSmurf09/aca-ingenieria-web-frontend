export const LogsEndPoints = {
  LIST: `/log/list`,
  MODULES: `/log/modules`,
  FIND_ONE: (id: number) => `/log/${id}`,
  ERRORS: `/log/errors`,
  FIND_ONE_ERROR: (id: number) => `/log/errors/${id}`,
};
