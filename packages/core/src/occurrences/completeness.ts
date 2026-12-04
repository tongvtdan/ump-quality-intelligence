// Adapted from missingOccurrences in src/lib/occurrences.js at e22fb30.
import type { InspectionOccurrence } from "../model/characteristic";

const MAX_OCCURRENCE_QUANTITY = 1000;

export function isValidOccurrenceQuantity(quantity: number): boolean {
  return Number.isSafeInteger(quantity) && quantity >= 1 && quantity <= MAX_OCCURRENCE_QUANTITY;
}

export function missingOccurrences(items: readonly InspectionOccurrence[]): boolean {
  const verifiedGroups = new Set<string>();
  return items.some((item) => {
    const quantity = item.quantity ?? 1;
    if (!isValidOccurrenceQuantity(quantity)) return true;
    if (quantity === 1) return item.instancesExpanded === true || item.occurrenceIndex !== undefined;
    const groupId = item.groupId || item.id;
    if (item.instancesExpanded !== true || !groupId?.trim()) return true;
    if (verifiedGroups.has(groupId)) return false;

    const group = items.filter((other) => (other.groupId || other.id) === groupId);
    if (group.length !== quantity ||
        group.some((other) => other.quantity !== quantity || other.instancesExpanded !== true)) return true;
    const ids = group.flatMap(({ id }) => id === undefined ? [] : [id]);
    if (new Set(ids).size !== ids.length) return true;
    const indices = new Set(group.map((other) => other.occurrenceIndex));
    for (let index = 1; index <= quantity; index += 1) {
      if (!indices.has(index)) return true;
    }
    verifiedGroups.add(groupId);
    return false;
  });
}
