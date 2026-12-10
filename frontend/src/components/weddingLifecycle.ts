export const WEDDING_LIFECYCLE_STAGES = [
  { value: "DRAFT", label: "Draft" },
  { value: "PLANNING", label: "Planning" },
  { value: "INVITATIONS_STARTED", label: "Invitations Started" },
  { value: "RSVP_IN_PROGRESS", label: "RSVP in Progress" },
  { value: "WEDDING_IN_PROGRESS", label: "Wedding in Progress" },
  { value: "COMPLETED", label: "Completed" },
  { value: "ARCHIVED", label: "Archived" },
] as const;

export function getWeddingStatusLabel(status: string): string {
  return WEDDING_LIFECYCLE_STAGES.find((s) => s.value === status)?.label || status;
}
