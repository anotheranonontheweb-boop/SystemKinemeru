import { type NextRequest, NextResponse } from "next/server"
import { supabase } from "@/lib/supabase"

export async function GET() {
  try {
    // Get pending reward redemptions
    const { data: redemptions, error } = await supabase
      .from('reward_redemptions')
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: false })

    if (error) {
      console.error("[v0] Fetch redemptions error:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Get user details for each redemption
    const redemptionsWithUsers = await Promise.all(
      (redemptions || []).map(async (r) => {
        const { data: user } = await supabase
          .from('users')
          .select('name, email, grade, avatar')
          .eq('id', r.user_id)
          .single()
        const { data: stats } = await supabase
          .from('user_stats')
          .select('points')
          .eq('user_id', r.user_id)
          .single()
        return { ...r, user, stats }
      })
    )

    return NextResponse.json({ redemptions: redemptionsWithUsers })
  } catch (err) {
    console.error("[v0] Error fetching redemptions:", err)
    return NextResponse.json({ error: "Failed to fetch redemptions" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { userId, rewardId, rewardName, pointsCost } = body

    if (!userId || !rewardId || !rewardName || !pointsCost) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Check if user has enough points
    const { data: userStats, error: statsError } = await supabase
      .from('user_stats')
      .select('points')
      .eq('user_id', userId)
      .single()

    if (statsError || !userStats || userStats.points < pointsCost) {
      return NextResponse.json({ error: "Not enough points" }, { status: 400 })
    }

    // Create redemption request
    const { data: redemption, error } = await supabase
      .from('reward_redemptions')
      .insert({
        user_id: userId,
        reward_id: rewardId,
        reward_name: rewardName,
        points_cost: pointsCost,
        status: 'pending'
      })
      .select()
      .single()

    if (error) {
      console.error("[v0] Redemption error:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, redemption })
  } catch (err) {
    console.error("[v0] Error creating redemption:", err)
    return NextResponse.json({ error: "Failed to create redemption" }, { status: 500 })
  }
}
