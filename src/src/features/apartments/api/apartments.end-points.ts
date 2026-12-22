export const ApartmentsEndPoints = {
  LIST: `/apartment/list`,
  AVAILABLE_RESIDENTS: `/apartment/available-residents`,
  CREATE: `/apartment/create`,
  UPDATE: (id: number) => `/apartment/update/${id}`,
  REMOVE: (id: number) => `/apartment/${id}`,
  ASSIGN: (id: number) => `/apartment/${id}/residents`,
  UNASSIGN: (id: number, userId: number) => `/apartment/${id}/residents/${userId}`,
};
