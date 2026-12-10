import { PerfPerson } from '../performance/performance.models';

/** Learning & development models (LoqaHRAPI LoqaHR.Dtos.Learning). Enums travel as their names. */
export type CourseDelivery = 'Classroom' | 'Online' | 'Blended' | 'ELearning' | 'OnTheJob';
export type CourseProvider = 'Internal' | 'External';
export type SessionStatus = 'Planned' | 'Open' | 'Completed' | 'Cancelled';
export type EnrollmentStatus = 'PendingApproval' | 'Enrolled' | 'Rejected' | 'Cancelled' | 'Completed' | 'NoShow' | 'Failed';
export type EnrollmentSource = 'Self' | 'Manager' | 'Hr' | 'LearningPlan' | 'Idp';
export type LearningRecordType = 'Course' | 'ExternalTraining' | 'ELearning' | 'Certification' | 'Other';
export type LearningRecordSource = 'Enrollment' | 'TrainingRequest' | 'Import' | 'Manual';
export type PlanTargetType = 'AllEmployees' | 'Department' | 'JobPosition' | 'Employee';
export type MandatoryStatus = 'Completed' | 'InProgress' | 'Pending' | 'Overdue' | 'Expired';
export type LicenseState = 'Valid' | 'ExpiringSoon' | 'Expired' | 'NoExpiry';

export const DELIVERIES: CourseDelivery[] = ['Classroom', 'Online', 'Blended', 'ELearning', 'OnTheJob'];
export const RECORD_TYPES: LearningRecordType[] = ['Course', 'ExternalTraining', 'ELearning', 'Certification', 'Other'];
export const TARGET_TYPES: PlanTargetType[] = ['AllEmployees', 'Department', 'JobPosition', 'Employee'];

export interface Lookup { id: number; name: string; }
export interface CourseCompetency { competencyId: number; competencyName?: string; level: number; }
export interface Course {
  id: number; code: string; title: string; description?: string; categoryId?: number | null; categoryName?: string;
  delivery: CourseDelivery; provider: CourseProvider; providerName?: string; durationHours: number; cost: number; url?: string;
  externalCode?: string; validityMonths?: number | null; selfEnroll: boolean; isActive: boolean; competencies: CourseCompetency[];
  upcomingSessions: number; completions: number; averageRating?: number; myStatus?: EnrollmentStatus; isMandatoryForMe: boolean;
}
export interface Session {
  id: number; courseId: number; courseTitle: string; courseCode: string; delivery: CourseDelivery; startDate: string; endDate: string;
  enrollmentDeadline?: string; location?: string; onlineLink?: string; instructor?: string; capacity: number; status: SessionStatus;
  notes?: string; enrolled: number; pending: number; seatsLeft: number; canRequest: boolean; myStatus?: EnrollmentStatus; myEnrollmentId?: number;
}
export interface Enrollment {
  id: number; employee: PerfPerson; courseId: number; courseTitle: string; courseCode?: string; delivery: CourseDelivery; url?: string;
  sessionId?: number; sessionStart?: string; sessionEnd?: string; location?: string; onlineLink?: string; source: EnrollmentSource;
  status: EnrollmentStatus; reason?: string; createdAt: string; completedOn?: string; score?: number; hours?: number; certificateNumber?: string;
  feedbackRating?: number; feedbackComment?: string; canCancel: boolean; canGiveFeedback: boolean;
}
export interface LearningRecord {
  id: number; employee: PerfPerson; type: LearningRecordType; source: LearningRecordSource; title: string; courseId?: number; courseCode?: string;
  provider?: string; completedOn: string; hours: number; score?: number; certificateNumber?: string; expiresOn?: string; isExpired: boolean; notes?: string;
}
export interface PlanTarget { targetType: PlanTargetType; targetValue?: string | null; targetName?: string; }
export interface LearningPlan {
  id: number; name: string; description?: string; startDate: string; dueDays: number; isActive: boolean; courses: Lookup[]; targets: PlanTarget[];
  assigned: number; completed: number; overdue: number; compliance: number;
}
export interface MandatoryCourse {
  planId: number; planName: string; employee: PerfPerson; courseId: number; courseTitle: string; courseCode?: string; dueDate: string;
  status: MandatoryStatus; completedOn?: string; expiresOn?: string;
}
export interface License {
  documentId: number; employee: PerfPerson; typeName: string; number?: string; issuer?: string; issueDate?: string; expiryDate?: string;
  daysLeft?: number; state: LicenseState; hasFile: boolean;
}
export interface TrainingNeed {
  courseId?: number; courseTitle?: string; competencyId?: number; competencyName?: string; employees: number; covered: number; people: PerfPerson[];
}
export interface LearningSummary {
  activeCourses: number; upcomingSessions: number; pendingRequests: number; completionsThisYear: number; hoursThisYear: number;
  averageRating?: number; compliance?: number; overdueMandatory: number; licensesExpiring: number; licensesExpired: number; costThisYear: number;
}
export interface MyLearning { enrollments: Enrollment[]; mandatory: MandatoryCourse[]; records: LearningRecord[]; licenses: License[]; hoursThisYear: number; }
export interface ImportResult {
  total: number; imported: number; skipped: number; failed: number; applied: boolean;
  rows: { row: number; employeeCode?: string; courseCode?: string; result: string; errors: string[] }[];
}
