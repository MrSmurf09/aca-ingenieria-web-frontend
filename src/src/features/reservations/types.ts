export const RESERVATION_STATUSES = ['pending', 'approved', 'rejected', 'cancelled'] as const;
export type ReservationStatus = (typeof RESERVATION_STATUSES)[number];

export interface CommonAreaDto {
  id: number;
  name: string;
  description: string;
  capacity: number;
  openTime: string;
  closeTime: string;
  requiresApproval: boolean;
  isActive: boolean;
}

export type CommonAreaBodyDto = Omit<CommonAreaDto, 'id'>;

export interface ReservationDto {
  id: number;
  commonAreaId: number;
  commonAreaName: string;
  tower: string;
  number: string;
  date: string;
  startTime: string;
  endTime: string;
  status: ReservationStatus;
}

export interface ReservationBodyDto {
  commonAreaId: number;
  date: string;
  startTime: string;
  endTime: string;
  apartmentId?: number;
}

export interface ReservationPageDto {
  items: ReservationDto[];
  total: number;
  page: number;
  limit: number;
}

export type ReservationAction = 'approve' | 'reject' | 'cancel';
