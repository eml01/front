export interface ILog {
  id?: string;
  accountId?: string;
  departmentId?: string;
  departmentName?: string;
  userId?: string;
  action?: string;
  comment?: string;
  dateCreated: number;
  user?: {
    name?: string;
    email?: string;
  };
}
