import { redirect } from "next/navigation";

/** Former registration route. Registration is closed; never render a form. */
export default function ResearchSignUpPage() {
  redirect("/research/sign-in");
}