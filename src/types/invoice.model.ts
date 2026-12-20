export interface IInvoice {
  id: string;
  invoice_id: string;
  invoice_pdf: string;
  status: string;
  total: number;
  date: string;
  peppol?: boolean;
}
export interface ICreditNote {
  id: string;
  credit_note_id: string;
  credit_note_pdf: string;
  status: string;
  total: number;
  date: string;
  peppol?: boolean;
}
