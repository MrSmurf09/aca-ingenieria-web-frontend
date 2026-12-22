export const INCIDENT_STATUSES = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type IncidentStatus = (typeof INCIDENT_STATUSES)[number];

export const INCIDENT_PRIORITIES = ['low', 'medium', 'high'] as const;
export type IncidentPriority = (typeof INCIDENT_PRIORITIES)[number];

// Where an incident may go next (same map as the API; the API is the one that enforces it).
export const INCIDENT_TRANSITIONS: Record<IncidentStatus, IncidentStatus[]> = {
  open: ['in_progress', 'closed'],
  in_progress: ['resolved'],
  resolved: ['in_progress', 'closed'],
  closed: [],
};

export interface IncidentDto {
  id: number;
  title: string;
  description: string;
  priority: IncidentPriority;
  status: IncidentStatus;
  apartmentId: number | null;
  tower: string | null;
  number: string | null;
  reportedById: number;
  reporterName: string;
  createdAt: string;
}

export interface IncidentCommentDto {
  id: number;
  authorId: number;
  authorName: string;
  body: string;
  createdAt: string;
}

export interface IncidentDetailDto extends IncidentDto {
  comments: IncidentCommentDto[];
}

export interface IncidentBodyDto {
  title: string;
  description: string;
  priority: IncidentPriority;
  apartmentId?: number;
}

export interface IncidentPageDto {
  items: IncidentDto[];
  total: number;
  page: number;
  limit: number;
}

export interface IncidentListQuery {
  page: number;
  limit: number;
  search: string;
  status: IncidentStatus | undefined;
  priority: IncidentPriority | undefined;
}
