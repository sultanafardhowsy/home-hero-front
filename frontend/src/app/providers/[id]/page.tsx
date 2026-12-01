import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { PublicProvider } from "@/lib/api";
import { SITE_URL, metaText, serverGet } from "@/lib/server-api";
import ProviderView from "./ProviderView";

type Props = { params: Promise<{ id: string }> };

const isId = (id: string) => /^[a-f0-9]{24}$/i.test(id);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const provider = isId(id) ? await serverGet<PublicProvider>(`/api/providers/${id}`) : null;
  if (!provider) return { title: "Provider not found — HomeHero" };
  const title = `${provider.businessName} — HomeHero`;
  const services = provider.listings.map((l) => l.title).slice(0, 3).join(", ");
  const description = metaText(
    provider.bio ||
      `${provider.businessName}${provider.serviceArea ? ` in ${provider.serviceArea}` : ""}${services ? `: ${services}` : ""}. Book online with HomeHero.`
  );
  const url = `${SITE_URL}/providers/${provider._id}`;
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url, type: "profile" } };
}

export default async function ProviderPage({ params }: Props) {
  const { id } = await params;
  if (!isId(id)) notFound();
  const provider = await serverGet<PublicProvider>(`/api/providers/${id}`);
  if (!provider) notFound();
  return <ProviderView provider={provider} />;
}
