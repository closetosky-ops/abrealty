import { env } from "cloudflare:workers";
import { chatGPTSignInPath, getChatGPTUser } from "../chatgpt-auth";
import { serveSite } from "../../site/app.js";
import tourChecklist from "../../site/downloads/chicagoland-home-tour-checklist.pdf?inline";
import photoChecklist from "../../site/downloads/photo-ready-home-checklist.pdf?inline";

export const dynamic = "force-dynamic";

const guideAssets = { buy: tourChecklist, sell: photoChecklist };

async function respond(request: Request) {
  const user = await getChatGPTUser();
  return serveSite(request, env, user, chatGPTSignInPath("/studio/"), guideAssets);
}

export const GET = respond;
export const POST = respond;
