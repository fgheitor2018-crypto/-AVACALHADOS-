export const brl = (cents: number) =>
  (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const dateBR = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });

export const monthBR = (isoDate: string) =>
  new Date(isoDate + "T12:00:00").toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
