import Link from "next/link";
import { ArrowLeft, PackageSearch } from "lucide-react";
import { StoreHeader } from "@/components/shop/store-header";
import { StoreFooter } from "@/components/shop/store-footer";

export default function ProductNotFound() {
  return (
    <div className="store">
      <StoreHeader />
      <main className="order-main order-complete">
        <PackageSearch size={48} strokeWidth={1.3} />
        <h1>상품을 찾을 수 없어요</h1>
        <p>상품 주소를 확인하거나 다른 좋은 물건을 만나보세요.</p>
        <Link className="continue-shopping" href="/#collection"><ArrowLeft size={16} /> 모든 상품 보기</Link>
      </main>
      <StoreFooter />
    </div>
  );
}
