export const VisitsEndPoints = {
  LIST: `/visit/list`,
  CREATE: `/visit/create`,
  UPDATE: (id: number) => `/visit/update/${id}`,
  ACTION: (id: number, action: string) => `/visit/${id}/${action}`,
  REMOVE: (id: number) => `/visit/${id}`,
};
