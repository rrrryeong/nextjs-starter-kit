import { shopLanguage, storeCode } from "@/lib/shopizer-server";
export async function GET() {
  const paymentModule = process.env.SHOPIZER_PAYMENT_MODULE; const type = process.env.SHOPIZER_PAYMENT_TYPE;
  const labels: Record<string, string> = { MONEYORDER: "은행 입금", COD: "수령 시 결제", INVOICE: "청구서 결제", DIRECTBANK: "계좌 이체" };
  const paymentMethods = paymentModule && type && labels[type] ? [{ module: paymentModule, type, label: labels[type] }] : [];
  return Response.json({ store: storeCode(), currency: process.env.SHOPIZER_CURRENCY || "CAD", language: shopLanguage(), paymentMethods });
}
