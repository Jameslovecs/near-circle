import { getChatGPTUser } from "./chatgpt-auth";
import NearApp from "./near-app";
export const dynamic = "force-dynamic";
export default async function Home() {
  const u = await getChatGPTUser();
  return <NearApp signedIn={!!u} />;
}
