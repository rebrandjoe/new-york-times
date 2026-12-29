import { redirect } from "next/navigation";
import { ResearchAuthBounce } from "./bounce";

type Props = { searchParams: Promise<{ token_hash?: string; type?: string; next?: string }> };

export default async function ResearchAuthEnter({ searchParams }: Props) {
  const params = await searchParams;
  const token = params.token_hash?.trim();
  if (!token) redirect("/research/sign-in?redirectTo=%2Fresearch");
  const type = params.type === "email" ? "email" : "magiclink";
  const next = params.next?.startsWith("/research") ? params.next : "/research";
  return <ResearchAuthBounce token={token} type={type} next={next} />;
}
