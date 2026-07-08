import type { PolicyViolation } from "../check-invoice.types.js";

export function checkMealAttendeeCount(category: string, attendees: number | undefined): PolicyViolation | null {
  if (category !== "meals") {
    return null;
  }

  if (attendees !== undefined && attendees !== null) {
    return null;
  }

  return {
    ruleId: "MEAL-01",
    note: "Meal submissions must include an attendee count; it is missing.",
  };
}
