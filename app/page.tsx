import { Home } from "@/components/Home";
import { upcoming } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function Page() {
  return <Home events={await upcoming()} />;
}
