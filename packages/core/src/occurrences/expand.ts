import type { InspectionCharacteristic } from "../model/characteristic";
import { isValidOccurrenceQuantity } from "./completeness";

interface ExpandedOccurrenceFields {
  id: string;
  balloonNo: string;
  groupId: string;
  quantity: number;
  occurrenceIndex: number;
  instancesExpanded: true;
  samples: NonNullable<InspectionCharacteristic["samples"]>;
}

export type ExpandedOccurrence<T extends InspectionCharacteristic = InspectionCharacteristic> =
  Omit<T, keyof ExpandedOccurrenceFields> & ExpandedOccurrenceFields;

/** Expand an unmeasured repeat into rows with stable IDs derived from its group identity. */
export function expandOccurrences<T extends InspectionCharacteristic>(characteristic: T, balloonIndex: number): ExpandedOccurrence<T>[] | null;
export function expandOccurrences(characteristic: InspectionCharacteristic, balloonIndex: number): ExpandedOccurrence[] | null {
  const {
    id, groupId: existingGroupId, quantity = 1, occurrenceIndex, instancesExpanded, samples, ...spec
  } = characteristic;
  const groupId = existingGroupId ?? id;
  if (!isValidOccurrenceQuantity(quantity) || quantity === 1 || !Number.isSafeInteger(balloonIndex) || balloonIndex < 1) return null;
  if (!groupId?.trim() || instancesExpanded || occurrenceIndex !== undefined) return null;

  // Aggregate samples have no known occurrence assignment.
  if (Object.values(samples ?? {}).some((sample) => sample != null && (typeof sample !== "string" || sample.trim() !== ""))) return null;

  return Array.from({ length: quantity }, (_, index) => ({
    ...spec,
    ...(spec.dual ? { dual: { ...spec.dual } } : {}),
    id: `${groupId}:${index + 1}`,
    balloonNo: `${balloonIndex}.${index + 1}`,
    groupId,
    quantity,
    occurrenceIndex: index + 1,
    instancesExpanded: true,
    samples: {},
  }));
}
