import Link from "next/link";
import { Package, ShoppingBag, Truck } from "lucide-react";

export function StoreFooter() {
  return (
    <>
      <div className="store-benefits">
        <span><Truck size={20} />5만원 이상 무료배송</span>
        <span><Package size={20} />정성스럽게 준비하는 포장</span>
        <span><ShoppingBag size={20} />오래 곁에 둘 좋은 물건</span>
      </div>
      <footer className="store-footer">
        <div><Link className="store-logo" href="/">ondo<span>온도</span></Link><p>일상을 위한, 적당한 온도.</p></div>
        <div className="footer-right"><span>라이프스타일 샘플 스토어 · 실제 결제는 제공하지 않습니다.</span><span>© 2026 ONDO. ALL RIGHTS RESERVED.</span></div>
      </footer>
    </>
  );
}
