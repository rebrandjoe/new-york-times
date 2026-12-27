import { redirect } from "next/navigation";

type Props = { params: Promise<{ id: string }> };

export default async function RedirectSession({ params }: Props) {
  const { id } = await params;
  redirect(`/research?session=${id}`);
}
