import { Suspense } from "react";
import { Chat } from "@/components/Chat";

/**
 * The portfolio embeds this page and passes its theme: ?pal=green when the visitor
 * picked the green theme there. Anything else gets the default red theme.
 */
async function Themed({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const { pal } = await searchParams;
  return (
    <div className="theme" data-pal={pal === "green" ? "green" : "original"}>
      <Chat />
    </div>
  );
}

export default function Page(props: PageProps<"/">) {
  return (
    <Suspense
      fallback={
        <div className="theme" data-pal="original">
          <Chat />
        </div>
      }
    >
      <Themed searchParams={props.searchParams} />
    </Suspense>
  );
}
