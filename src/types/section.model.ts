import { IAddress } from './address.model';

export interface ISectionAddress {
  city?: string;
  country?: string;
  street?: string;
  zip?: string;
  lat?: number;
  lng?: number;
}
export interface ISection extends ISectionAddress {
  address?: IAddress;
  id?: string;
  name?: string;
  section_name?: string;
  shortcode?: string | null;
  color?: string;
  background?: string;
  place_of_work?: string;
  jointCommittee?: string | null;
  employmentType?: string | null;
  ebloxBranchNumber?: string | null;
}
