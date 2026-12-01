export const inspectionStatuses = ["OPEN", "OK", "NG"] as const;

export type InspectionStatus = (typeof inspectionStatuses)[number];
