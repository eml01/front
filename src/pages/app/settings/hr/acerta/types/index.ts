export type AcertaOption = {
  id: string;
  label: string;
};

export type AcertaOptions = {
  jointCommittees: AcertaOption[];
  employmentTypes: AcertaOption[];
};

export type V4AcertaSettings = {
  jointCommitteeDefault: string | null;
};

export type UpdateAcertaSettingsPayload = {
  jointCommitteeDefault: string | null;
};
