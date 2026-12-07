import type { NextRequest } from "next/server";
import { createBeforeAfterPostHandler } from "@/lib/api/handlers";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  return createBeforeAfterPostHandler()(req);
}
