/** Whether a freshly mounted workspace should enter the live research state. */
export function shouldResumeResearch(input: {
  status: string;
  sessionId: string;
  handoffId: string | null;
}) {
  if (input.status === "investigating") return true;
  return Boolean(input.handoffId && input.handoffId === input.sessionId);
}
