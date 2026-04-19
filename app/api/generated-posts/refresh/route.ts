import { NextRequest, NextResponse } from "next/server";
import { generateAndPersistPosts } from "../../../../lib/generatePosts";

export async function POST(req: NextRequest) {
  const auth = req.headers.get("authorization");
  const expected = process.env.CRON_SECRET ? `Bearer ${process.env.CRON_SECRET}` : null;

  if (expected && auth !== expected) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await generateAndPersistPosts();
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ error: "Refresh failed" }, { status: 500 });
  }
}
