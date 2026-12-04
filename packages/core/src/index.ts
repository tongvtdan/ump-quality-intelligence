export { mapPdfCoordinatesToRelative, mapRelativeCoordinatesToPdf, orthogonalRotation, rotateCharacteristicCoordinates, rotateNormalizedPoint } from "./balloons/coordinates";
export type { OrthogonalRotation, PdfPageCoordinates, Point } from "./balloons/coordinates";
export { getDefaultBalloonPosition, getLeaderGeometry, getLeaderLine } from "./balloons/leader";
export { getDualLimits, getLimits, parseNumber } from "./inspection/limits";
export type { DualInspectionLimits, InspectionLimits } from "./inspection/limits";
export { getStatus, inspectionStatuses, overallProjectStatus, overallStatus } from "./inspection/status";
export type { InspectionStatus, OverallInspectionStatus } from "./inspection/status";
export { CHARACTERISTIC_SCHEMA_VERSION, createCharacteristic } from "./model/characteristic";
export type { Characteristic, CharacteristicSeed, CharacteristicType, InspectionCharacteristic, InspectionDrawing, InspectionOccurrence, InspectionSpec, Samples } from "./model/characteristic";
export { missingOccurrences } from "./occurrences/completeness";
export { expandOccurrences } from "./occurrences/expand";
export type { ExpandedOccurrence } from "./occurrences/expand";
export { parseDimension } from "./parsing/dimension";
export type { DimensionParseResult, ParsedDimension } from "./parsing/dimension";
export { parseClipboardGrid } from "./samples/clipboard";
export { computeAutoFillSampleUpdates, computePastedSampleUpdates } from "./samples/updates";
export type { InvalidPastedSampleCell, PastedSampleResult, SampleFillMode, SampleUpdates } from "./samples/updates";
export { ARCSECONDS_PER_DEGREE, parseAngleToArcseconds } from "./units/angles";
export { formatDecimalToDms } from "./units/dms";
export {
  MM_PER_INCH,
  convertLinearValue,
  convertToleranceString,
  getDefaultUnit,
  isDualDimensionConsistent,
  normalizeUnitSystem,
} from "./units/linear";
export type { DualDimensionCheck, DualDimensionPart, LinearUnit, UnitSystem } from "./units/linear";
