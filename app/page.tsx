import { connection } from "next/server";
import { Chat } from "@/components/Chat";

/**
 * Rendered per request (connection()) so the CSP nonce from proxy.ts reaches every script.
 * The portfolio embeds this page and passes its theme: ?pal=green when the visitor picked
 * the green theme there. Anything else gets the default red theme.
 */
export default async function Page({ searchParams }: PageProps<"/">) {
  await connection();
  const { pal } = await searchParams;
  return (
    <div className="theme" data-pal={pal === "green" ? "green" : "original"}>
      <Chat />
    </div>
  );
}
