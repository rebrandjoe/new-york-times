import { redirect } from "next/navigation";
import { researchDestination } from "@/lib/research/destination";
import { ResearchAuthBounce } from "./bounce";

type Props = { searchParams: Promise<{ token_hash?: string; type?: string; next?: string }> };

export default async function ResearchAuthEnter({ searchParams }: Props) {
  const params = await searchParams;
  const token = params.token_hash?.trim();
  if (!token) redirect("/research/sign-in?redirectTo=%2Fresearch");
  const type = params.type === "email" ? "email" : "magiclink";
  const next = researchDestination(params.next);
  const callback = `/research/auth/callback?token_hash=${encodeURIComponent(token)}&type=${type}&next=${encodeURIComponent(next)}`;
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: `location.replace(${JSON.stringify(callback)})` }} />
      <ResearchAuthBounce token={token} type={type} next={next} />
    </>
  );
}
