import { GalleryClient } from "@/components/GalleryClient";
import { isTokenProtectionEnabled } from "@/lib/auth";
import { getPresentations } from "@/lib/presentations";

export default function HomePage() {
  const presentations = getPresentations();
  const authEnabled = isTokenProtectionEnabled();

  return (
    <GalleryClient presentations={presentations} authEnabled={authEnabled} />
  );
}
