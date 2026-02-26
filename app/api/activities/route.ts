import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/db"

export async function GET(request: NextRequest) {
  try {
    const userId = request.nextUrl.searchParams.get("userId")

    if (!userId) {
      return NextResponse.json({ error: "User ID is required" }, { status: 400 })
    }

    const db = await getDatabase()
    const activities = await db.findActivitiesByUserId(Number.parseInt(userId))

    return NextResponse.json({
      activities: activities || [],
    })
  } catch (error) {
    console.error("[v0] Activities fetch error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
