export interface UpcomingVisitDto {
  id: number;
  visitorName: string;
  visitDate: string;
  status: string;
  tower: string;
  number: string;
}

export interface UpcomingReservationDto {
  id: number;
  commonAreaName: string;
  date: string;
  startTime: string;
  endTime: string;
  status: string;
  tower: string;
  number: string;
}

export interface RecentIncidentDto {
  id: number;
  title: string;
  priority: 'low' | 'medium' | 'high';
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  createdAt: string;
}

// A section is missing when the person cannot see its module.
export interface DashboardSummaryDto {
  visits?: { today: number; inside: number; upcoming: UpcomingVisitDto[] };
  // `today` only comes for those who manage reservations.
  reservations?: { pending: number; today?: number; upcoming: UpcomingReservationDto[] };
  incidents?: { open: number; inProgress: number; recent: RecentIncidentDto[] };
  apartments?: { total: number; withoutResidents: number };
}
