// Adapted from missingOccurrences in src/lib/occurrences.js at e22fb30.
export interface InspectionOccurrence {
  id?: string;
  groupId?: string;
  quantity?: number;
  occurrenceIndex?: number;
  instancesExpanded?: boolean;
}

const MAX_OCCURRENCE_QUANTITY = 1000;

export function missingOccurrences(items: readonly InspectionOccurrence[]): boolean {
  return items.some((item) => {
    const quantity = item.quantity ?? 1;
    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > MAX_OCCURRENCE_QUANTITY) return true;
    if (quantity === 1) return false;
    const groupId = item.groupId || item.id;
    if (!item.instancesExpanded || !groupId) return true;

    const group = items.filter((other) => (other.groupId || other.id) === groupId);
    if (group.length !== quantity ||
        group.some((other) => other.quantity !== quantity || !other.instancesExpanded)) return true;
    const indices = new Set(group.map((other) => other.occurrenceIndex));
    for (let index = 1; index <= quantity; index += 1) {
      if (!indices.has(index)) return true;
    }
    return false;
  });
}
