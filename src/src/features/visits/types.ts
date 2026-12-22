export const VISIT_STATUSES = ['expected', 'inside', 'left', 'cancelled'] as const;
export type VisitStatus = (typeof VISIT_STATUSES)[number];

export interface VisitDto {
  id: number;
  apartmentId: number;
  tower: string;
  number: string;
  visitorName: string;
  visitorDocument: string;
  vehiclePlate: string | null;
  visitDate: string;
  status: VisitStatus;
  checkedInAt: string | null;
  checkedOutAt: string | null;
}

export interface VisitBodyDto {
  visitorName: string;
  visitorDocument: string;
  vehiclePlate?: string;
  visitDate: string;
  apartmentId?: number;
}

export interface VisitPageDto {
  items: VisitDto[];
  total: number;
  page: number;
  limit: number;
}

export interface VisitListQuery {
  page: number;
  limit: number;
  search: string;
  status: VisitStatus | undefined;
}

export type VisitAction = 'check-in' | 'check-out' | 'cancel';
