const API_BASE = (import.meta.env["VITE_API_URL"] || "").replace(/\/$/, "");

export type UserRole = "buyer" | "supplier" | "admin";

export interface AuthUser {
  id: number;
  email: string;
  name: string;
  company: string;
  role: UserRole;
  approved?: boolean;
}

export type WorkflowStage =
  "REQUEST" | "VERIFY" | "MATCH" | "COMPARE" | "APPROVE" | "PAY" | "CHECK" | "SHIP" | "DELIVER";

export interface RequisitionItem {
  id: number;
  part_number: string;
  description: string;
  quantity: number;
  unit: string;
  specs: string;
  verification_status: string;
  verification_note: string;
}

export interface RequisitionQuote {
  id: number;
  supplier_id: number;
  supplier_name: string;
  rating: number;
  unit_price_total: number;
  shipping_cost: number;
  total_price: number;
  currency: string;
  lead_time_days: number;
  availability_status: string;
  notes: string;
  status: string;
}

export interface RequisitionDetail {
  id: number;
  reference_code: string;
  buyer_id: number;
  vessel_name: string;
  destination_port: string;
  eta: string;
  required_delivery_date: string;
  raw_prompt: string;
  source_mode: "text" | "bom" | "plm";
  stage: WorkflowStage;
  status_detail: string;
  approved_quote_id: number | null;
  payment_status: string;
  created_at: string;
  updated_at: string;
  verification_report: {
    passed: boolean;
    checkedCount: number;
    errors: Array<{ description?: string; field?: string; issues: string[] }>;
    warnings: Array<{ description: string; notes: string[] }>;
  } | null;
  items: RequisitionItem[];
  attachments: Array<{ id: number; filename: string; size_bytes: number }>;
  rfqs: Array<{ id: number; supplier_id: number; supplier_name: string; status: string }>;
  quotes: RequisitionQuote[];
  payments: Array<{
    id: number;
    provider: string;
    provider_ref: string;
    amount_cents: number;
    status: string;
  }>;
  qualityChecks: Array<{ id: number; passed: number; notes: string; checked_at: string }>;
  shipment: {
    carrier: string;
    tracking_number: string;
    status: string;
    pod_signed_by: string;
    pod_notes: string;
  } | null;
  activities: Array<{
    id: number;
    actor_role: string;
    from_stage: string | null;
    to_stage: string;
    action: string;
    created_at: string;
  }>;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = typeof window !== "undefined" ? window.localStorage.getItem("reoship_token") : null;
  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: "include",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  getMe: () => request<{ user: AuthUser | null }>("/api/auth/me"),
  login: (email: string, password: string) =>
    request<{ user: AuthUser; token: string }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  register: (payload: {
    name: string;
    email: string;
    company: string;
    password: string;
    role: "buyer" | "supplier";
  }) =>
    request<{ user: AuthUser; token: string }>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  logout: () => request<{ ok: boolean }>("/api/auth/logout", { method: "POST" }),
  submitWaitlist: (payload: {
    name: string;
    email: string;
    company: string;
    phone: string;
    role: string;
    mainPort: string;
    needs: string;
  }) =>
    request<{ id: number; status: string }>("/api/waitlist", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getLatestSummary: () =>
    request<{
      latest: {
        id: number;
        reference_code: string;
        vessel_name: string;
        destination_port: string;
        stage: WorkflowStage;
        status_detail: string;
      } | null;
    }>("/api/requisitions/latest-summary"),
  listRequisitions: () => request<{ requisitions: RequisitionDetail[] }>("/api/requisitions"),
  getRequisition: (id: number) =>
    request<{ requisition: RequisitionDetail }>(`/api/requisitions/${id}`),
  createRequisition: (payload: {
    vesselName: string;
    destinationPort: string;
    eta: string;
    requiredDeliveryDate: string;
    rawPrompt: string;
    sourceMode: "text" | "bom" | "plm";
    items?: Array<{
      partNumber?: string;
      description: string;
      quantity: number;
      unit?: string;
      specs?: string;
    }>;
    attachment?: { filename: string; mimeType: string; contentBase64: string };
  }) =>
    request<{ requisition: RequisitionDetail }>("/api/requisitions", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  importPlm: (assemblyId: string, useSandboxSample: boolean) =>
    request<{
      source: string;
      assemblyId: string;
      items: Array<{
        partNumber: string;
        description: string;
        quantity: number;
        unit: string;
        specs: string;
      }>;
    }>("/api/plm/import", {
      method: "POST",
      body: JSON.stringify({ assemblyId, useSandboxSample }),
    }),
  verifyRequisition: (id: number) =>
    request<{ passed: boolean; requisition: RequisitionDetail }>(`/api/requisitions/${id}/verify`, {
      method: "POST",
    }),
  matchSuppliers: (id: number) =>
    request<{ requisition: RequisitionDetail }>(`/api/requisitions/${id}/match`, {
      method: "POST",
    }),
  submitQuote: (
    id: number,
    payload: {
      supplierId?: number;
      unitPriceTotal: number;
      shippingCost: number;
      leadTimeDays: number;
      availabilityStatus: string;
      notes?: string;
    },
  ) =>
    request<{ requisition: RequisitionDetail }>(`/api/requisitions/${id}/quotes`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  approveQuote: (id: number, quoteId: number) =>
    request<{ requisition: RequisitionDetail }>(`/api/requisitions/${id}/approve`, {
      method: "POST",
      body: JSON.stringify({ quoteId }),
    }),
  initiatePayment: (id: number) =>
    request<{
      paymentId: number;
      provider: string;
      providerRef: string;
      signature: string;
      amountCents: number;
      currency: string;
      requisition: RequisitionDetail;
    }>(`/api/requisitions/${id}/pay/initiate`, { method: "POST" }),
  verifyPayment: (id: number, paymentId: number, signature: string) =>
    request<{ requisition: RequisitionDetail }>(`/api/requisitions/${id}/pay/verify`, {
      method: "POST",
      body: JSON.stringify({ paymentId, signature }),
    }),
  recordCheck: (
    id: number,
    payload: {
      packingListOk: boolean;
      certificatesOk: boolean;
      quantityOk: boolean;
      notes?: string;
    },
  ) =>
    request<{ requisition: RequisitionDetail }>(`/api/requisitions/${id}/check`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  dispatchShipment: (id: number, payload: { carrier: string; status: string }) =>
    request<{ requisition: RequisitionDetail }>(`/api/requisitions/${id}/ship`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  confirmDelivery: (id: number, payload: { signedBy: string; notes?: string }) =>
    request<{ requisition: RequisitionDetail }>(`/api/requisitions/${id}/deliver`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};
