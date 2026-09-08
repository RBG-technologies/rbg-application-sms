export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LEAVE';

export type ProgramType = 'MAIN_COURSE' | 'JOB_GUARANTEE';

export type CalendarDayType = 'CLASS' | 'SUNDAY' | 'HOLIDAY' | 'NO_CLASS' | 'SUNDAY_OVERRIDE';

export interface AttendanceRecordDto {
  id?: number;
  studentId: number;
  studentCode: string;
  studentName: string;
  courseId: number;
  courseName: string;
  batchId: number;
  batchNumber: number;
  attendanceDate: string;
  programType: ProgramType;
  status: AttendanceStatus | null;
  remarks?: string;
}

export interface AttendanceItemRequest {
  studentId: number;
  status: AttendanceStatus;
  remarks?: string;
}

export interface BulkAttendanceRequest {
  attendanceDate: string;
  programType: ProgramType;
  batchId?: number;
  records: AttendanceItemRequest[];
}

export interface AttendanceSummaryDto {
  totalCalendarDays: number;
  classDays: number;
  sundays: number;
  holidays: number;
  noClassDays: number;
  present: number;
  absent: number;
  leave: number;
  attendancePercentage: number;
}

export interface DayStatusDto {
  date: string;
  dayOfMonth: number;
  dayOfWeek: string;
  dayType: CalendarDayType;
  isSunday: boolean;
  holidayName?: string;
  canMarkAttendance: boolean;
}

export interface StudentMonthlyRowDto {
  studentId: number;
  studentCode: string;
  studentName: string;
  courseName: string;
  batchNumber: number;
  dailyStatus: Record<number, string>;
  presentCount: number;
  absentCount: number;
  leaveCount: number;
  attendancePercentage: number;
}

export interface MonthlyAttendanceMatrixDto {
  year: number;
  month: number;
  daysInMonth: number;
  days: DayStatusDto[];
  students: StudentMonthlyRowDto[];
  overallSummary: AttendanceSummaryDto;
}
