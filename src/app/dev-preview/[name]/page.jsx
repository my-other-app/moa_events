import { notFound } from "next/navigation";
import { PREVIEWS } from "@/dev-preview/registry";

/*
 * /dev-preview/{name}: one Figma state rendered from a fixture with the
 * frame's own sample copy, for the pixel check (e2e/tools/pixel_all.sh).
 * Development only: a production build answers 404.
 */
export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };

export default async function Preview({ params }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { name } = await params;
  const render = PREVIEWS[name];
  if (!render) notFound();
  return render();
}
