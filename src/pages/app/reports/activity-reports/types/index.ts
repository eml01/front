export type ExportActivityReportPayload = {
  sectionId: string | null | undefined;
  groupBy: string;
  type: string;
  userRecordId: string | null;
  userCategoryId: string | null;
  start: number;
  end: number;
}
