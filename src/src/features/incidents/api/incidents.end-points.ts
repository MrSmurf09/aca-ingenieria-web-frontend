export const IncidentsEndPoints = {
  LIST: `/incident/list`,
  FIND_ONE: (id: number) => `/incident/${id}`,
  CREATE: `/incident/create`,
  UPDATE: (id: number) => `/incident/update/${id}`,
  STATUS: (id: number) => `/incident/${id}/status`,
  COMMENT: (id: number) => `/incident/${id}/comment`,
  REMOVE: (id: number) => `/incident/${id}`,
};
