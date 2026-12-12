export const NEWSLETTER_CANCEL_REASONS = [
  "I receive too many emails.",
  "The content is no longer relevant to my interests.",
  "I don't have enough time to read the newsletters.",
  "I receive similar updates from other sources.",
  "Other reason.",
] as const;

export const PREMIUM_CANCEL_REASONS = [
  "The subscription is too expensive.",
  "I don't use the premium benefits enough.",
  "The content does not meet my expectations.",
  "I am switching to another service.",
  "Other reason.",
] as const;

export type CancelKind = "newsletter" | "premium";

export type CancelCopy = {
  kind: CancelKind;
  heading: string;
  supporting: string;
  dropdownLabel: string;
  reasons: readonly string[];
  placeholder: string;
  buttonLabel: string;
  secondary: string;
  successHeading: string;
  successMessage: string;
  accessEndLabel?: string | null;
};

export function newsletterCopy(): CancelCopy {
  return {
    kind: "newsletter",
    heading: "We're sorry to see you go.",
    supporting:
      "Before you unsubscribe from The MMWA Briefing, could you tell us why you're leaving? Your feedback will help The Mmwa Health Network improve its newsletter.",
    dropdownLabel: "Why are you unsubscribing?",
    reasons: NEWSLETTER_CANCEL_REASONS,
    placeholder: "Select a reason (optional)",
    buttonLabel: "Unsubscribe",
    secondary:
      "Changed your mind? You can continue receiving The MMWA Briefing by keeping your subscription active.",
    successHeading: "You've been unsubscribed.",
    successMessage:
      "You have successfully unsubscribed from The MMWA Briefing. You will no longer receive our weekly newsletter.\n\nThank you for being part of our readership. We appreciate your time with us.",
  };
}

export function premiumCopy(accessEndLabel?: string | null): CancelCopy {
  return {
    kind: "premium",
    heading: "We're sorry to see you go.",
    supporting:
      "Before cancelling your MMWA Premium subscription, could you tell us why you're leaving? Your feedback will help The Mmwa Health Network improve its premium services.",
    dropdownLabel: "Why are you cancelling your MMWA Premium subscription?",
    reasons: PREMIUM_CANCEL_REASONS,
    placeholder: "Select a reason (optional)",
    buttonLabel: "Cancel MMWA Premium",
    secondary: "We appreciate your support and would be glad to welcome you back in the future.",
    successHeading: "Your MMWA Premium subscription has been cancelled.",
    successMessage:
      "Your subscription cancellation has been processed successfully. Thank you for being part of MMWA Premium and supporting The Mmwa Health Network. We appreciate your time with us.",
    accessEndLabel: accessEndLabel ?? null,
  };
}
