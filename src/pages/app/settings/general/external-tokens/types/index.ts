export type ExternalTokenTeam = {
  name: string;
  website: string | null;
  contactEmail: string | null;
  logoPath: string | null;
}

export type ExternalTokenDepartment = {
  id: string;
  company: string;
  shortcode: string;
}

export type ExternalToken = {
  id: string;
  readonly: boolean;
  abilities: string[];
  team: ExternalTokenTeam;
  departments: ExternalTokenDepartment[];
}
