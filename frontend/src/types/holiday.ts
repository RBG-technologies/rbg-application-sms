import { CalendarDayType, ProgramType } from './attendance';

export interface HolidayDto {
  id: number;
  holidayDate: string;
  holidayName: string;
  dayType: CalendarDayType;
  programType?: ProgramType;
  remarks?: string;
}

export interface CreateHolidayRequest {
  holidayDate: string;
  holidayName: string;
  dayType?: CalendarDayType;
  programType?: ProgramType;
  remarks?: string;
}
