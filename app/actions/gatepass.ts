"use server"

import { getSupabaseServerClient } from "@/lib/supabase/server"
import type { CreateGatepassRequest } from "@/lib/types"
import { revalidatePath } from "next/cache"

export async function createGatepassRequest(data: CreateGatepassRequest) {
  try {
    const supabase = await getSupabaseServerClient()

    // Ensure the request is made by an authenticated user to satisfy RLS
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError) {
      console.error("[v0] Auth error while creating gatepass:", authError)
      return { success: false, error: "Authentication failed. Please sign in and try again." }
    }

    if (!user) {
      return { success: false, error: "You must be signed in to submit a request." }
    }

    const { data: request, error } = await supabase
      .from("gatepass_requests")
      .insert([
        {
          // Required by schema and RLS
          student_id: user.id,
          student_email: user.email,

          // Form-provided fields
          student_name: data.student_name,
          roll_number: data.roll_number,
          destination: data.destination,
          purpose: data.purpose,
          // Map to schema field name
          departure_datetime: data.date_time,
          duration: data.duration,
          parent_email: data.parent_email,
          // Let DB default handle status
        },
      ])
      .select()
      .single()

    if (error) {
      console.error("[v0] Error creating gatepass request:", error)
      return { success: false, error: error.message }
    }

    // TODO: Send email to parent with approval link
    // const approvalLink = `${process.env.NEXT_PUBLIC_APP_URL}/parent-approval/${request.id}`
    // await sendApprovalEmail(data.parent_email, approvalLink, data.student_name)

    revalidatePath("/dashboard")
    return { success: true, data: request }
  } catch (error) {
    console.error("[v0] Unexpected error:", error)
    return { success: false, error: "An unexpected error occurred" }
  }
}

export async function getGatepassRequest(id: string) {
  try {
    const supabase = await getSupabaseServerClient()

    const { data, error } = await supabase.from("gatepass_requests").select("*").eq("id", id).single()

    if (error) {
      console.error("[v0] Error fetching gatepass request:", error)
      return { success: false, error: error.message }
    }

    return { success: true, data }
  } catch (error) {
    console.error("[v0] Unexpected error:", error)
    return { success: false, error: "An unexpected error occurred" }
  }
}

export async function updateGatepassStatus(id: string, status: "approved" | "rejected") {
  try {
    const supabase = await getSupabaseServerClient()

    const { data, error } = await supabase
      .from("gatepass_requests")
      .update({
        status,
        parent_response_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("[v0] Error updating gatepass status:", error)
      return { success: false, error: error.message }
    }

    revalidatePath("/dashboard")
    revalidatePath(`/parent-approval/${id}`)
    return { success: true, data }
  } catch (error) {
    console.error("[v0] Unexpected error:", error)
    return { success: false, error: "An unexpected error occurred" }
  }
}

export async function getAllGatepassRequests() {
  try {
    const supabase = await getSupabaseServerClient()

    const { data, error } = await supabase
      .from("gatepass_requests")
      .select("*")
      .order("created_at", { ascending: false })

    if (error) {
      console.error("[v0] Error fetching gatepass requests:", error)
      return { success: false, error: error.message }
    }

    return { success: true, data }
  } catch (error) {
    console.error("[v0] Unexpected error:", error)
    return { success: false, error: "An unexpected error occurred" }
  }
}
