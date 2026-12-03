import { NextResponse, type NextRequest } from "next/server";
import { getPosition, isAddress } from "@/lib/gno";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const id = Number(req.nextUrl.searchParams.get("id"));
  const addr = req.nextUrl.searchParams.get("addr") ?? "";
  if (!Number.isInteger(id) || id < 1 || !isAddress(addr)) {
    return NextResponse.json({ error: "Invalid parameters." }, { status: 400 });
  }
  try {
    return NextResponse.json(await getPosition(id, addr));
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Query failed." }, { status: 502 });
  }
}
