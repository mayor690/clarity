import { NextResponse, type NextRequest } from "next/server";
import { getPortfolio, isAddress } from "@/lib/gno";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const addr = req.nextUrl.searchParams.get("addr") ?? "";
  if (!isAddress(addr)) return NextResponse.json({ error: "Invalid address." }, { status: 400 });
  try {
    return NextResponse.json(await getPortfolio(addr));
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Query failed." }, { status: 502 });
  }
}
