import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccessGateClient } from "@/components/AccessGateClient";
import { isTokenProtectionEnabled, sanitizeNextPath } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Masuk dengan Token — Presentasi Hub",
  description: "Verifikasi token akses untuk membuka galeri presentasi.",
};

interface AksesPageProps {
  searchParams: Promise<{ next?: string; error?: string }>;
}

export default async function AksesPage({ searchParams }: AksesPageProps) {
  if (!isTokenProtectionEnabled()) {
    redirect("/");
  }

  const params = await searchParams;
  const nextPath = sanitizeNextPath(params.next);

  return (
    <AccessGateClient nextPath={nextPath} initialError={params.error} />
  );
}
