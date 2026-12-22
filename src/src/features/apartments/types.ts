export type ResidentRelation = 'owner' | 'tenant';

export interface ResidentDto {
  userId: number;
  name: string;
  email: string;
  relation: ResidentRelation;
}

export interface ApartmentDto {
  id: number;
  tower: string;
  number: string;
  floor: number;
  isActive: boolean;
  residents: ResidentDto[];
}

export type ApartmentBodyDto = Pick<ApartmentDto, 'tower' | 'number' | 'floor' | 'isActive'>;

export interface ApartmentPageDto {
  items: ApartmentDto[];
  total: number;
  page: number;
  limit: number;
}

export interface AvailableResidentDto {
  id: number;
  name: string;
  email: string;
}

export interface ApartmentListQuery {
  page: number;
  limit: number;
  search: string;
}
