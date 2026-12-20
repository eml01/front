export type HrSheetExportFile = {
  name: string;
  url: string;
};

export type HrSheetExportCreatedBy = {
  recordId: string;
  displayName: string;
};

export type HrSheetExportChild = {
  id: string;
  createdAt: string;
  sendingDate: string | null;
  start: string;
  end: string;
  period: string;
  createdBy: HrSheetExportCreatedBy;
  files: HrSheetExportFile[];
};

export type HrSheetExport = {
  id: string;
  createdAt: string;
  sendingDate: string | null;
  start: string;
  end: string;
  period: string;
  createdBy: HrSheetExportCreatedBy;
  files: HrSheetExportFile[];
  export: {
    exported: boolean;
    partner: string;
    url: string;
  } | null;
  latestExport: {
    sentAt: string;
    successful: boolean | null;
    exportedAt: string | null;
  } | null;
  children: HrSheetExportChild[];
};

export type V4HrSheetExportsResponse = {
  exports: HrSheetExport[];
  down: boolean;
}