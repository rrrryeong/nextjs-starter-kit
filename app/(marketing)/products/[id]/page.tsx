import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductDetail } from "@/components/shop/product-detail";
import { products } from "@/lib/shop";

type Props = { params: Promise<{ id: string }> };

export function generateStaticParams() {
  return products.map((product) => ({ id: String(product.id) }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const product = products.find((item) => String(item.id) === id);
  if (!product) return { title: "상품을 찾을 수 없어요" };
  return { title: product.name, description: product.description };
}

export default async function ProductPage({ params }: Props) {
  const { id } = await params;
  const product = products.find((item) => String(item.id) === id);
  if (!product) notFound();
  return <ProductDetail key={product.id} product={product} />;
}
