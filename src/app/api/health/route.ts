import { GEMINI_DEFAULTS } from "@/lib/constants";
import { jsonNoStore } from "@/lib/api/route-helpers";
import { PhotographyCoachService } from "@/lib/gemini/client";

export const dynamic = "force-dynamic";

export async function GET() {
  const service = new PhotographyCoachService();
  return jsonNoStore({
    status: "ok",
    stateless: true,
    imagesStoredServerSide: 0,
    model: process.env.GEMINI_MODEL || GEMINI_DEFAULTS.model,
    liveAiConfigured: service.isLiveAiAvailable(),
  });
}
