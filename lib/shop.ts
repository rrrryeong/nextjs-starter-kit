export type Product = {
  id: number;
  name: string;
  englishName: string;
  category: string;
  price: number;
  color: string;
  image: string;
  label: string;
  description: string;
  story: string;
  material: string;
  size: string;
  care: string;
};

export const products: Product[] = [
  {
    id: 1, name: "데일리 세라믹 머그", englishName: "Daily Ceramic Mug", category: "키친", price: 18000,
    color: "크림 화이트 · 320ml", image: "photo-1514228742587-6b1558fcca3d", label: "BEST",
    description: "하루를 여는 커피 한 잔, 잠깐의 여유를 위한 따뜻한 차. 담백한 색감의 머그로 매일의 작은 순간을 채워보세요.",
    story: "아침 식탁부터 늦은 오후의 책상까지. 손이 자주 가는 물건일수록 편안하고 단정하기를 바랍니다. 부드러운 크림 화이트와 간결한 형태가 어느 공간에나 자연스럽게 어울립니다.",
    material: "세라믹", size: "용량 320ml", care: "부드러운 스펀지로 세척해 주세요. 급격한 온도 변화와 강한 충격을 피하고, 세척 후 충분히 건조해 주세요.",
  },
  {
    id: 2, name: "소프트 리넨 쿠션", englishName: "Soft Linen Cushion", category: "패브릭", price: 29000,
    color: "내추럴 베이지 · 45×45cm", image: "photo-1584100936595-c0654b55a2e2", label: "",
    description: "소파 한쪽에, 좋아하는 의자 위에. 차분한 베이지와 리넨의 자연스러운 결이 공간에 편안한 온기를 더합니다.",
    story: "잠깐 기대어 쉬는 순간에도 나만의 취향이 느껴지도록. 꾸미지 않은 듯한 색감과 소박한 질감으로, 매일 머무는 자리를 조금 더 포근하게 만들어보세요.",
    material: "리넨 패브릭", size: "45 × 45cm", care: "찬물에 중성세제로 부드럽게 손세탁해 주세요. 비틀어 짜거나 고온 건조하지 말고 그늘에서 자연 건조해 주세요.",
  },
  {
    id: 3, name: "우드 다이닝 체어", englishName: "Wood Dining Chair", category: "리빙", price: 128000,
    color: "내추럴 오크", image: "photo-1598300042247-d088f8ab3a91", label: "NEW",
    description: "함께 식사하고 이야기를 나누는 자리. 자연스러운 나무의 색감으로 일상의 풍경을 따뜻하게 완성하는 다이닝 체어입니다.",
    story: "식탁 앞에서 보내는 시간이 조금 더 다정해지기를 바랍니다. 오래 바라봐도 편안한 디자인과 나무 고유의 결이 공간에 조용히 스며듭니다.",
    material: "오크 우드", size: "내추럴 오크 · 1인용", care: "부드러운 마른 천으로 닦아 주세요. 직사광선과 습기를 피하고, 바닥 보호 패드를 함께 사용해 주세요.",
  },
  {
    id: 4, name: "모닝 글라스 화병", englishName: "Morning Glass Vase", category: "리빙", price: 24000,
    color: "클리어 · 20cm", image: "photo-1578500494198-246f612d3b3d", label: "",
    description: "꽃 한 송이와 창가의 빛만으로도 충분해요. 맑은 유리 화병에 계절의 작은 표정을 담아보세요.",
    story: "산책길에 만난 가지 하나, 오늘의 기분을 닮은 꽃 한 송이. 투명한 유리는 담긴 것의 아름다움을 그대로 보여주며, 익숙한 공간에 새로운 장면을 만듭니다.",
    material: "유리", size: "높이 20cm", care: "미지근한 물과 부드러운 스펀지로 세척해 주세요. 급격한 온도 변화와 충격에 주의하고 평평한 곳에 놓아 주세요.",
  },
  {
    id: 5, name: "내추럴 코튼 토트", englishName: "Natural Cotton Tote", category: "패브릭", price: 22000,
    color: "아이보리 · 코튼 100%", image: "photo-1590874103328-eac38a683ce7", label: "",
    description: "가벼운 외출부터 동네 장보기까지. 오늘 필요한 물건을 담아 함께 나서기 좋은, 담백한 코튼 토트입니다.",
    story: "책 한 권과 작은 소지품을 담고 가볍게 집을 나서는 날. 자연스러운 아이보리 컬러와 코튼의 편안한 촉감이 매일의 옷차림에 부담 없이 어울립니다.",
    material: "코튼 100%", size: "아이보리 · 토트형", care: "오염된 부분은 중성세제로 가볍게 닦아 주세요. 세탁 시 수축이나 형태 변화가 생길 수 있으니 손세탁 후 그늘에서 건조해 주세요.",
  },
  {
    id: 6, name: "우드 서빙 보드", englishName: "Wood Serving Board", category: "키친", price: 32000,
    color: "아카시아 · 30cm", image: "photo-1556911220-bff31c812dba", label: "BEST",
    description: "갓 구운 빵, 좋아하는 치즈, 계절의 과일. 자연스러운 나무의 결 위에 소박한 한 끼를 차려보세요.",
    story: "정성껏 준비한 음식이 조금 더 맛있어 보이도록. 아카시아 고유의 색감과 결을 살린 보드가 평범한 식탁에도 작은 즐거움을 더합니다.",
    material: "아카시아 우드", size: "길이 30cm", care: "물에 오래 담그지 말고 세척 후 바로 닦아 건조해 주세요. 식기세척기 사용을 피하고, 필요할 때 식품용 우드 오일로 관리해 주세요.",
  },
];

export type Cart = Record<number, number>;
export const TEST_ACCOUNT = { id: "ondo-test", name: "온도 테스트", email: "test@ondo.example" };
export const TEST_COUPON = { id: "welcome-3000", name: "첫 만남 3,000원 할인 쿠폰", minimum: 50000, discount: 3000 };
export const money = (value: number) => value.toLocaleString("ko-KR") + "원";
export const photo = (id: string, width = 700) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=85`;

export function sanitizeCart(value: unknown): Cart {
  if (!value || typeof value !== "object") return {};
  const cart: Cart = {};
  for (const p of products) {
    const quantity = (value as Cart)[p.id];
    if (Number.isSafeInteger(quantity) && quantity > 0) cart[p.id] = Math.min(quantity, 99);
  }
  return cart;
}

export function canUseCoupon(subtotal: number, loggedIn: boolean, couponUsed: boolean) {
  return loggedIn && !couponUsed && subtotal >= TEST_COUPON.minimum;
}

export function orderSummary(cart: Cart, couponSelected = false, loggedIn = false, couponUsed = false) {
  const cleanCart = sanitizeCart(cart);
  const subtotal = products.reduce((sum, p) => sum + p.price * (cleanCart[p.id] || 0), 0);
  const eligible = canUseCoupon(subtotal, loggedIn, couponUsed);
  const discount = couponSelected && eligible ? TEST_COUPON.discount : 0;
  // Free shipping is based on the merchandise subtotal before coupon discounts.
  const shipping = subtotal === 0 || subtotal >= 50000 ? 0 : 3000;
  return { subtotal, eligible, discount, shipping, total: subtotal + shipping - discount };
}
