export type Mapped = "approved" | "pending" | "rejected" | "cancelled" | "expired" | "ignore";

export function mapMpStatus(status: string, detail?: string): Mapped {
  switch (status) {
    case "approved": return "approved";
    case "pending": case "in_process": case "authorized": return "pending";
    case "rejected": return "rejected";
    case "cancelled": return detail === "expired" ? "expired" : "cancelled";
    default: return "ignore"; // refunded, charged_back, in_mediation: a diretoria analisa
  }
}
