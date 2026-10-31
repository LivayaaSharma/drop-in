
export type UserRole = 'student' | 'tutor' | 'professor';

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
}
