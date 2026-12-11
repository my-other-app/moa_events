import { notFound } from "next/navigation";
import RequestAnswers from "@/components/requestanswers";
import { pageMetadata } from "@/seo/metadata";
import { isRequestToken } from "@/server/flows";

/*
 * /requests/{token}/answers: change the answers of a registration still under review (the request page's "Edit
 * my answers", backend BATCH23 `answers_url`). The server checks the address's shape (else a 404); the answers
 * are read and saved in the browser, the token being the only credential. Never indexed, and other sites hear
 * only the site's origin.
 */
export const dynamic = "force-dynamic";

export const metadata = {
  ...pageMetadata({ title: "Edit your answers", description: "Change your answers while your registration is under review.", path: null }),
  robots: { index: false, follow: false },
  referrer: "strict-origin",
};

export default async function RequestAnswersPage({ params }) {
  const { token } = await params;
  if (!isRequestToken(token)) notFound();
  return <RequestAnswers token={token} />;
}
