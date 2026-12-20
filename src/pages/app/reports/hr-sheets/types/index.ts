export type PeriodType = 'month' | 'month-full-weeks' | 'week'

export type ViewMode = 'planned' | 'clocking'

export type TimesheetDetailParams = {
  month: string
  periodType?: PeriodType
  week?: string
  viewMode?: ViewMode
  engine?: string
}

export type TimesheetValidatePayload = {
  departmentId: number
  month: string
  periodType?: PeriodType
  week?: string | null
}

export type UseTimesheetDetailParams = {
  profileRecordId: string | null
  month: string
  periodType?: PeriodType
  week?: string
  viewMode?: ViewMode
  engine?: string
}

export type TimesheetMutationParams = {
  recordId: string
  departmentId: number
  month: string
  periodType?: PeriodType
  week?: string | null
}

export type TimesheetMassValidatePayload = {
  departmentId: number
  recordIds: number[]
  month: string
  periodType?: PeriodType
  week?: string | null
}

export type TimesheetExcelExportParams = {
  month: string
  periodType?: PeriodType
  viewMode?: ViewMode
  /** Absent : tout le departement pour le mois. */
  recordId?: string
}

/** Une cellule modifiee a la main, telle que hr_timesheet_updates la garde. */
export type TimesheetHistoryEntry = {
  id: number
  date: string
  code: string
  value: number
  viewMode: 'PLANNED' | 'CLOCKIN'
  modifiedAt: string | null
  author: string | null
}

export type HrSheetBroadcastEvent = {
  employeeId: string
  monthDate: string
  periodType: string | null
  weekDate: string | null
  finishedAt: string
}
