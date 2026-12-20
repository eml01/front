export type V4DocumentSettings = {
  general: {
    automaticContracts: boolean;
    groupDocumentSignatures: boolean;
    autoApproveDocuments: boolean;
    emailSettings: {
      users: [];
      types: [];
    };
    reminderPeriod: number | null;
    yousign: boolean;
    yousignCredits: number;
  };
  mobile: {
    allowContractSignature: boolean;
  };
  pos: {
    allowContractSignature: boolean;
  };
};
