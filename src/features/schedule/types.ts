export type OfficeHourStatus = 'scheduled' | 'open' | 'closed' | 'canceled';

export type OfficeHour = {
  id: string;
  host_id: string;
  course: string;
  topic?: string | null
  location: string;
  starts_at: string;
  ends_at: string;
  status: OfficeHourStatus;
};

export type NewOfficeHour = Omit<OfficeHour, 'id' | 'host_id' | 'status'>;
