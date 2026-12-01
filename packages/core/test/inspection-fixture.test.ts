import { expect, test } from "vitest";
import cases from "../../../fixtures/synthetic/inspection-limits.json";
import { getStatus, inspectionStatuses } from "../src";

test("the synthetic inspection cases cover every inspection status", () => {
  expect(new Set(cases.map(({ expectedStatus }) => expectedStatus))).toEqual(
    new Set(inspectionStatuses),
  );
});

test.each(cases)("$case is $expectedStatus", ({ characteristic, sampleCount, expectedStatus }) => {
  expect(getStatus(characteristic, sampleCount)).toBe(expectedStatus);
});
