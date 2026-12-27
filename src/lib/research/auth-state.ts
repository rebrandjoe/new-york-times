export type ResearchAuthState = {
  status: "idle" | "error" | "success";
  message?: string;
};

export const initialResearchAuthState: ResearchAuthState = { status: "idle" };
