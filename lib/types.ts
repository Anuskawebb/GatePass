export interface GatepassRequest {
  id: string
  student_name: string
  roll_number: string
  destination: string
  purpose: string
  date_time: string
  duration: string
  parent_email: string
  status: "pending" | "approved" | "rejected"
  parent_response_at: string | null
  created_at: string
  updated_at: string
}

export interface CreateGatepassRequest {
  student_name: string
  roll_number: string
  destination: string
  purpose: string
  date_time: string
  duration: string
  parent_email: string
}
