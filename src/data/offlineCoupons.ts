import { StoreCoupon } from '../types/product';

export const OFFLINE_COUPONS: StoreCoupon[] = [
  {
    "id": "cpn-donki",
    "storeId": "don-quijote",
    "storeNameEn": "Don Quijote",
    "storeNameJa": "ドン・キホーテ",
    "storeCategory": "discount",
    "brandColor": "#0B3D91",
    "badgeText": "MOST POPULAR",
    "headlineDiscount": "TAX-FREE 10% + UP TO 7% OFF",
    "taxFreePercent": 10,
    "maxExtraDiscountPercent": 7,
    "barcodeValue": "9910082450177",
    "validUntil": "2027-03-31",
    "redemptionCount": 48920,
    "tiers": [
      {
        "minSpendJpy": 10000,
        "extraDiscountPercent": 5,
        "label": "¥10,000+ (excl. tax) → 10% Tax-Free + 5% OFF"
      },
      {
        "minSpendJpy": 30000,
        "extraDiscountPercent": 7,
        "label": "¥30,000+ (excl. tax) → 10% Tax-Free + 7% OFF"
      }
    ],
    "cashierNoteJa": "店員の方へ：AI Pharma外国人観光客向け 免税＋割引クーポンを使用します。バーコードをスキャンしてください。",
    "terms": [
      "Valid for short-term international visitors showing an original physical passport.",
      "Present this live screen to the cashier BEFORE checkout scanning begins. Screenshots are not accepted.",
      "Excludes alcohol, tobacco, POSA cards, and select luxury watches."
    ],
    "applicableCategories": [
      "cosmetics",
      "snacks",
      "medicine",
      "beverages",
      "daily"
    ],
    "translations": {
      "en": {
        "title": "Don Quijote Mega Tax-Free Discount",
        "subtitle": "10% Tax-Free + extra 5% (¥10,000+) or 7% OFF (¥30,000+) nationwide at Donki & MEGA Donki",
        "howToUse": "Show this live barcode screen + your physical passport at the Tax-Free register before payment."
      },
      "ja": {
        "title": "ドン・キホーテ 免税10%＋最大7%OFFクーポン",
        "subtitle": "全国のドン・キホーテ／MEGAドン・キホーテで利用可能",
        "howToUse": "お会計前にレジスタッフへ本画面とパスポート原本をご提示ください（スクショ不可）。"
      },
      "zh-TW": {
        "title": "唐吉訶德 免稅10%＋最高再折7% 優惠券",
        "subtitle": "滿 ¥10,000 享5%折扣，滿 ¥30,000 享7%折扣，全日本門市適用",
        "howToUse": "結帳前請向店員出示此即時畫面與實體護照（請勿使用截圖）。"
      },
      "zh-CN": {
        "title": "唐吉诃德 免税10%＋最高额外7%OFF 优惠券",
        "subtitle": "满10,000日元享5%OFF，满30,000日元享7%OFF，全日本门店通用",
        "howToUse": "结账前请向店员出示本实时页面及护照原件（截图无效）。"
      },
      "ko": {
        "title": "돈키호테 면세 10% + 최대 7% 추가 할인 쿠폰",
        "subtitle": "1만엔 이상 5% OFF / 3만엔 이상 7% OFF (일본 전역 매장)",
        "howToUse": "결제 전 계산대에서 여권 원본과 함께 이 실시간 화면을 제시하세요 (캡처 불가)."
      },
      "th": {
        "title": "คูปอง ดองกิโฮเต้ Tax-Free 10% + ลดเพิ่มสูงสุด 7%",
        "subtitle": "ช้อปครบ 10,000 เยนลดเพิ่ม 5% / ครบ 30,000 เยนลดเพิ่ม 7%",
        "howToUse": "แสดงหน้าจอคูปองสดนี้พร้อมพาสปอร์ตตัวจริงที่แคชเชียร์ก่อนชำระเงิน (ห้ามใช้ภาพแคปหน้าจอ)"
      },
      "vi": {
        "title": "Phiếu giảm giá Don Quijote Miễn thuế 10% + Giảm thêm đến 7%",
        "subtitle": "Hóa đơn từ ¥10,000 giảm thêm 5% / từ ¥30,000 giảm thêm 7% trên toàn Nhật Bản",
        "howToUse": "Xuất trình màn hình mã vạch trực tiếp này cùng hộ chiếu gốc trước khi thanh toán (không dùng ảnh chụp màn hình)."
      }
    }
  },
  {
    "id": "cpn-matsukiyo",
    "storeId": "matsumoto-kiyoshi",
    "storeNameEn": "Matsumoto Kiyoshi",
    "storeNameJa": "マツモトキヨシ",
    "storeCategory": "drugstore",
    "brandColor": "#F5B800",
    "badgeText": "DRUGSTORE #1",
    "headlineDiscount": "TAX-FREE 10% + UP TO 7% OFF",
    "taxFreePercent": 10,
    "maxExtraDiscountPercent": 7,
    "barcodeValue": "9920045190371",
    "validUntil": "2027-03-31",
    "redemptionCount": 39410,
    "tiers": [
      {
        "minSpendJpy": 10000,
        "extraDiscountPercent": 3,
        "label": "¥10,000–¥29,999 → 10% Tax-Free + 3% OFF"
      },
      {
        "minSpendJpy": 30000,
        "extraDiscountPercent": 5,
        "label": "¥30,000–¥49,999 → 10% Tax-Free + 5% OFF"
      },
      {
        "minSpendJpy": 50000,
        "extraDiscountPercent": 7,
        "label": "¥50,000+ → 10% Tax-Free + 7% OFF"
      }
    ],
    "cashierNoteJa": "店員の方へ：マツモトキヨシ免税＋AI Pharma割引クーポンです。購入金額に応じて3%〜7%割引を適用してください。",
    "terms": [
      "Usable at Matsumoto Kiyoshi & Cocokara Fine Tax-Free stores across Japan.",
      "Excludes counter cosmetics (SK-II, Shiseido Cle de Peau, etc.), baby formula, and magazines.",
      "Cannot be combined with other in-store discount coupons."
    ],
    "applicableCategories": [
      "cosmetics",
      "medicine",
      "daily",
      "snacks"
    ],
    "translations": {
      "en": {
        "title": "Matsumoto Kiyoshi Drugstore Coupon",
        "subtitle": "Save 10% Tax-Free + 3% / 5% / 7% OFF on skincare, OTC medicine & daily care",
        "howToUse": "Present the live coupon barcode + passport at the Tax-Free counter during checkout."
      },
      "ja": {
        "title": "マツモトキヨシ 免税10%＋最大7%OFF",
        "subtitle": "コスメ・医薬品・日用品のおまとめ買いにお得",
        "howToUse": "免税レジにてお会計前にバーコード画面をご提示ください。"
      },
      "zh-TW": {
        "title": "松本清藥妝 免稅10%＋最高7%OFF 優惠券",
        "subtitle": "消費滿1萬折3%、滿3萬折5%、滿5萬折7%",
        "howToUse": "結帳時於免稅櫃檯出示此條碼畫面與護照。"
      },
      "zh-CN": {
        "title": "松本清药妆 免税10%＋最高7%OFF 优惠券",
        "subtitle": "满1万日元减3%，满3万减5%，满5万减7%",
        "howToUse": "结账前向免税柜台店员出示实时条码与护照。"
      },
      "ko": {
        "title": "마츠모토키요시 면세 10% + 최대 7% 할인",
        "subtitle": "1만엔 3% / 3만엔 5% / 5만엔 이상 7% 추가 할인",
        "howToUse": "면세 카운터에서 결제 전 바코드와 여권을 함께 제시하세요."
      },
      "th": {
        "title": "คูปอง มัตสึโมโตะ คิโยชิ Tax-Free 10% + ลดเพิ่มสูงสุด 7%",
        "subtitle": "ลดเพิ่ม 3% / 5% / 7% สำหรับสกินแคร์ ยา และของใช้",
        "howToUse": "แสดงบาร์โค้ดนี้พร้อมพาสปอร์ตที่เคาน์เตอร์ Tax-Free"
      },
      "vi": {
        "title": "Phiếu giảm giá Matsumoto Kiyoshi Miễn thuế 10% + Giảm đến 7%",
        "subtitle": "Giảm thêm 3% (¥10k), 5% (¥30k) và 7% (¥50k+) cho mỹ phẩm & thuốc OTC",
        "howToUse": "Đưa mã vạch trực tiếp này và hộ chiếu tại quầy miễn thuế khi thanh toán."
      }
    }
  },
  {
    "id": "cpn-biccamera",
    "storeId": "bic-camera",
    "storeNameEn": "Bic Camera",
    "storeNameJa": "ビックカメラ",
    "storeCategory": "electronics",
    "brandColor": "#D6001C",
    "badgeText": "ELECTRONICS & DRUGS",
    "headlineDiscount": "TAX-FREE 10% + UP TO 7% OFF",
    "taxFreePercent": 10,
    "maxExtraDiscountPercent": 7,
    "barcodeValue": "9930077210948",
    "validUntil": "2027-03-31",
    "redemptionCount": 31280,
    "tiers": [
      {
        "minSpendJpy": 5000,
        "extraDiscountPercent": 7,
        "label": "Cameras, Beauty Devices, Watches, Toys → 10% + 7% OFF"
      },
      {
        "minSpendJpy": 5000,
        "extraDiscountPercent": 5,
        "label": "Cosmetics, OTC Medicine, Snacks & Daily Goods → 10% + 5% OFF"
      },
      {
        "minSpendJpy": 5000,
        "extraDiscountPercent": 3,
        "label": "Japanese Whisky & Sake (excl. Dassai/Hakkaisan) → 10% + 3% OFF"
      }
    ],
    "cashierNoteJa": "店員の方へ：ビックカメラ外国人観光客向けクーポン（家電7%・薬日用品5%・酒類3%割引）を適用してください。",
    "terms": [
      "Valid at Bic Camera, Kojima, and Sofmap Tax-Free counters nationwide.",
      "Excludes Apple products, Rolex, game consoles, and outlet/clearance items."
    ],
    "applicableCategories": [
      "cosmetics",
      "medicine",
      "snacks",
      "beverages",
      "daily"
    ],
    "translations": {
      "en": {
        "title": "Bic Camera All-in-One Tourist Coupon",
        "subtitle": "10% Tax-Free + 7% OFF electronics/toys & 5% OFF drugstore cosmetics/snacks",
        "howToUse": "Show barcode before paying at any Bic Camera, Kojima, or Sofmap Tax-Free register."
      },
      "ja": {
        "title": "ビックカメラ 免税10%＋最大7%OFF",
        "subtitle": "家電7%OFF・医薬品/化粧品5%OFF・日本酒3%OFF",
        "howToUse": "免税会計時にレジスタッフへご提示ください。"
      },
      "zh-TW": {
        "title": "Bic Camera 必酷 免稅10%＋最高7%OFF",
        "subtitle": "家電美容儀7%OFF、藥妝零食5%OFF、日本酒3%OFF",
        "howToUse": "於 Bic Camera / Kojima 免稅結帳前出示此條碼。"
      },
      "zh-CN": {
        "title": "Bic Camera 必客 免税10%＋最高7%OFF",
        "subtitle": "家电玩具7%OFF，药妆零食5%OFF，日本酒3%OFF",
        "howToUse": "免税结账前请出示本条码及护照。"
      },
      "ko": {
        "title": "빅카메라 면세 10% + 최대 7% 추가 할인",
        "subtitle": "가전·완구 7% / 화장품·의약품 5% / 주류 3% OFF",
        "howToUse": "면세 계산대에서 결제 전 바코드를 제시하세요."
      },
      "th": {
        "title": "คูปอง บิ๊กคาเมร่า Tax-Free 10% + ลดเพิ่มสูงสุด 7%",
        "subtitle": "เครื่องใช้ไฟฟ้า 7% / เครื่องสำอางและยา 5% / สาเกญี่ปุ่น 3%",
        "howToUse": "แสดงบาร์โค้ดนี้พร้อมพาสปอร์ตก่อนชำระเงิน"
      },
      "vi": {
        "title": "Phiếu giảm giá Bic Camera Miễn thuế 10% + Giảm thêm đến 7%",
        "subtitle": "Giảm 7% đồ điện tử/máy làm đẹp, 5% mỹ phẩm/thuốc/bánh kẹo, 3% rượu Nhật",
        "howToUse": "Xuất trình mã vạch tại quầy miễn thuế Bic Camera trước khi thanh toán."
      }
    }
  },
  {
    "id": "cpn-sundrug",
    "storeId": "sundrug",
    "storeNameEn": "Sundrug",
    "storeNameJa": "サンドラッグ",
    "storeCategory": "drugstore",
    "brandColor": "#E60012",
    "badgeText": "GREAT VALUE",
    "headlineDiscount": "TAX-FREE 10% + UP TO 7% OFF",
    "taxFreePercent": 10,
    "maxExtraDiscountPercent": 7,
    "barcodeValue": "9940061280514",
    "validUntil": "2027-03-31",
    "redemptionCount": 24150,
    "tiers": [
      {
        "minSpendJpy": 10000,
        "extraDiscountPercent": 3,
        "label": "¥10,000–¥29,999 → 10% Tax-Free + 3% OFF"
      },
      {
        "minSpendJpy": 30000,
        "extraDiscountPercent": 5,
        "label": "¥30,000–¥49,999 → 10% Tax-Free + 5% OFF"
      },
      {
        "minSpendJpy": 50000,
        "extraDiscountPercent": 7,
        "label": "¥50,000+ → 10% Tax-Free + 7% OFF"
      }
    ],
    "cashierNoteJa": "店員の方へ：サンドラッグ免税＋AI Pharma割引クーポンです。バーコードをスキャンしてください。",
    "terms": [
      "Valid at Sundrug & Drug Tops Tax-Free locations across Japan.",
      "Minimum ¥10,000 pre-tax purchase required for extra percentage discount."
    ],
    "applicableCategories": [
      "cosmetics",
      "medicine",
      "daily",
      "snacks"
    ],
    "translations": {
      "en": {
        "title": "Sundrug Tax-Free + Up to 7% OFF",
        "subtitle": "Famous for some of Tokyo & Osaka’s lowest everyday shelf prices on skincare & OTC drugs",
        "howToUse": "Show this coupon + passport at Sundrug Tax-Free checkout."
      },
      "ja": {
        "title": "サンドラッグ 免税10%＋最大7%OFF",
        "subtitle": "人気の医薬品・化粧品がさらにお得に",
        "howToUse": "お会計前にレジでご提示ください。"
      },
      "zh-TW": {
        "title": "大國 / Sundrug 尚都樂客 免稅10%＋最高7%OFF",
        "subtitle": "藥妝低價必逛！滿1萬折3%、滿3萬折5%、滿5萬折7%",
        "howToUse": "免稅結帳前出示此即時條碼畫面。"
      },
      "zh-CN": {
        "title": "Sundrug 尚都乐客 免税10%＋最高7%OFF",
        "subtitle": "人气药妆好价，最高叠加7%折扣",
        "howToUse": "免税结账前出示本条码与护照。"
      },
      "ko": {
        "title": "선드럭 면세 10% + 최대 7% 추가 할인",
        "subtitle": "화장품·의약품 알뜰 쇼핑 필수 쿠폰",
        "howToUse": "면세 계산대에서 여권과 함께 제시해 주세요."
      },
      "th": {
        "title": "คูปอง ซันดรัก (Sundrug) Tax-Free 10% + ลดเพิ่มสูงสุด 7%",
        "subtitle": "ร้านขายยาและเครื่องสำอางราคาย่อมเยา",
        "howToUse": "แสดงหน้าจอนี้พร้อมพาสปอร์ตที่แคชเชียร์"
      },
      "vi": {
        "title": "Phiếu giảm giá Sundrug Miễn thuế 10% + Giảm đến 7%",
        "subtitle": "Giảm thêm 3% / 5% / 7% cho mỹ phẩm và dược phẩm Nhật Bản",
        "howToUse": "Xuất trình mã vạch này cùng hộ chiếu trước khi thanh toán."
      }
    }
  },
  {
    "id": "cpn-tsuruha",
    "storeId": "tsuruha-drug",
    "storeNameEn": "Tsuruha Drug",
    "storeNameJa": "ツルハドラッグ",
    "storeCategory": "drugstore",
    "brandColor": "#008C45",
    "badgeText": "2,500+ STORES",
    "headlineDiscount": "TAX-FREE 10% + UP TO 7% OFF",
    "taxFreePercent": 10,
    "maxExtraDiscountPercent": 7,
    "barcodeValue": "9950039481126",
    "validUntil": "2027-03-31",
    "redemptionCount": 18740,
    "tiers": [
      {
        "minSpendJpy": 10000,
        "extraDiscountPercent": 3,
        "label": "¥10,000+ → 10% Tax-Free + 3% OFF"
      },
      {
        "minSpendJpy": 30000,
        "extraDiscountPercent": 5,
        "label": "¥30,000+ → 10% Tax-Free + 5% OFF"
      },
      {
        "minSpendJpy": 50000,
        "extraDiscountPercent": 7,
        "label": "¥50,000+ → 10% Tax-Free + 7% OFF"
      }
    ],
    "cashierNoteJa": "店員の方へ：ツルハグループ免税＋AI Pharma割引クーポンです。",
    "terms": [
      "Valid across Tsuruha Drug, Kusuri no Fukutaro, and B&D Drug Tax-Free branches."
    ],
    "applicableCategories": [
      "cosmetics",
      "medicine",
      "daily",
      "snacks"
    ],
    "translations": {
      "en": {
        "title": "Tsuruha Drug Nationwide Tourist Coupon",
        "subtitle": "Huge selection in Hokkaido, Tokyo, Kyoto, Osaka & Okinawa",
        "howToUse": "Present live screen + physical passport at checkout."
      },
      "ja": {
        "title": "ツルハドラッグ 免税10%＋最大7%OFF",
        "subtitle": "北海道から沖縄まで全国展開のドラッグストア",
        "howToUse": "免税レジでお会計前にご提示ください。"
      },
      "zh-TW": {
        "title": "鶴羽藥妝 Tsuruha 免稅10%＋最高7%OFF",
        "subtitle": "北海道、東京、大阪、沖繩皆有大量門市",
        "howToUse": "結帳前向店員出示即時畫面與護照。"
      },
      "zh-CN": {
        "title": "鹤羽药妆 Tsuruha 免税10%＋最高7%OFF",
        "subtitle": "日本全国超2500家门店可用",
        "howToUse": "结账前出示条码与护照。"
      },
      "ko": {
        "title": "츠루하 드럭 면세 10% + 최대 7% 할인",
        "subtitle": "홋카이도·도쿄·오사카·오키나와 전역 매장",
        "howToUse": "결제 전 면세 카운터에 제시하세요."
      },
      "th": {
        "title": "คูปอง สึรุฮะ ดรัก Tax-Free 10% + ลดเพิ่มสูงสุด 7%",
        "subtitle": "ใช้ได้กว่า 2,500 สาขาทั่วญี่ปุ่น",
        "howToUse": "แสดงหน้าจอนี้พร้อมพาสปอร์ตที่เคาน์เตอร์"
      },
      "vi": {
        "title": "Phiếu giảm giá Tsuruha Drug Miễn thuế 10% + Giảm đến 7%",
        "subtitle": "Áp dụng trên hệ thống hơn 2.500 nhà thuốc khắp Nhật Bản",
        "howToUse": "Đưa mã vạch cùng hộ chiếu khi thanh toán."
      }
    }
  },
  {
    "id": "cpn-edion",
    "storeId": "edion",
    "storeNameEn": "EDION",
    "storeNameJa": "エディオン",
    "storeCategory": "electronics",
    "brandColor": "#004EA2",
    "badgeText": "NAMBA & AKIHABARA",
    "headlineDiscount": "TAX-FREE 10% + 7% OFF",
    "taxFreePercent": 10,
    "maxExtraDiscountPercent": 7,
    "barcodeValue": "9960088124039",
    "validUntil": "2027-03-31",
    "redemptionCount": 14320,
    "tiers": [
      {
        "minSpendJpy": 5000,
        "extraDiscountPercent": 7,
        "label": "Appliances, Hair Dryers, Hobby & Toys → 10% + 7% OFF"
      },
      {
        "minSpendJpy": 5000,
        "extraDiscountPercent": 5,
        "label": "Cosmetics, Food & Daily Necessities → 10% + 5% OFF"
      }
    ],
    "cashierNoteJa": "店員の方へ：エディオン免税＋AI Pharma特別割引クーポンです。",
    "terms": [
      "Valid at EDION flagship stores (Namba, Akihabara, Shinsaibashi, Kyoto, Hiroshima)."
    ],
    "applicableCategories": [
      "daily",
      "cosmetics",
      "snacks"
    ],
    "translations": {
      "en": {
        "title": "EDION Electronics & Souvenir Coupon",
        "subtitle": "10% Tax-Free + 7% OFF beauty appliances, Pokémon/Gundam hobby & snacks",
        "howToUse": "Scan barcode at EDION Tax-Free register with your passport."
      },
      "ja": {
        "title": "エディオン 免税10%＋最大7%OFF",
        "subtitle": "美容家電・ホビー・お土産も充実",
        "howToUse": "免税会計時にご提示ください。"
      },
      "zh-TW": {
        "title": "愛電王 EDION 免稅10%＋最高7%OFF",
        "subtitle": "吹風機家電、寶可夢模型玩具與日用品一次買齊",
        "howToUse": "結帳前向店員出示此條碼畫面。"
      },
      "zh-CN": {
        "title": "爱电王 EDION 免税10%＋最高7%OFF",
        "subtitle": "电器、美容仪、宝可梦卡牌与手信一站购齐",
        "howToUse": "免税结账前出示本条码。"
      },
      "ko": {
        "title": "에디온(EDION) 면세 10% + 7% 추가 할인",
        "subtitle": "미용 가전·피규어·포켓몬 카드 쇼핑 추천",
        "howToUse": "면세 계산대에서 바코드를 제시하세요."
      },
      "th": {
        "title": "คูปอง เอดิออน (EDION) Tax-Free 10% + ลดเพิ่ม 7%",
        "subtitle": "เครื่องใช้ไฟฟ้า ของเล่น และของฝากยอดนิยม",
        "howToUse": "แสดงบาร์โค้ดนี้ที่เคาน์เตอร์ปลอดภาษี"
      },
      "vi": {
        "title": "Phiếu giảm giá EDION Miễn thuế 10% + Giảm thêm 7%",
        "subtitle": "Đồ gia dụng, máy làm đẹp, thẻ Pokémon và quà lưu niệm Nhật",
        "howToUse": "Đưa mã vạch tại quầy miễn thuế EDION trước khi thanh toán."
      }
    }
  },
  {
    "id": "cpn-cocokara",
    "storeId": "cocokara-fine",
    "storeNameEn": "Cocokara Fine",
    "storeNameJa": "ココカラファイン",
    "storeCategory": "drugstore",
    "brandColor": "#E9546B",
    "badgeText": "SHIBUYA & SHINJUKU",
    "headlineDiscount": "TAX-FREE 10% + UP TO 7% OFF",
    "taxFreePercent": 10,
    "maxExtraDiscountPercent": 7,
    "barcodeValue": "9970012849055",
    "validUntil": "2027-03-31",
    "redemptionCount": 21890,
    "tiers": [
      {
        "minSpendJpy": 10000,
        "extraDiscountPercent": 3,
        "label": "¥10,000–¥29,999 → 10% Tax-Free + 3% OFF"
      },
      {
        "minSpendJpy": 30000,
        "extraDiscountPercent": 5,
        "label": "¥30,000–¥49,999 → 10% Tax-Free + 5% OFF"
      },
      {
        "minSpendJpy": 50000,
        "extraDiscountPercent": 7,
        "label": "¥50,000+ → 10% Tax-Free + 7% OFF"
      }
    ],
    "cashierNoteJa": "店員の方へ：ココカラファイン免税＋AI Pharma割引クーポンです。購入金額に応じて3%〜7%割引を適用してください。",
    "terms": [
      "Valid at Cocokara Fine Tax-Free locations nationwide (MatsukiyoCocokara group)."
    ],
    "applicableCategories": [
      "cosmetics",
      "medicine",
      "daily",
      "snacks"
    ],
    "translations": {
      "en": {
        "title": "Cocokara Fine Cosmetics & Drugstore Coupon",
        "subtitle": "10% Tax-Free + 3% / 5% / 7% OFF — huge skincare selection in Shibuya & Shinjuku",
        "howToUse": "Present live screen + physical passport at Tax-Free checkout."
      },
      "ja": {
        "title": "ココカラファイン 免税10%＋最大7%OFF",
        "subtitle": "人気コスメ・医薬品がまとめてお得に",
        "howToUse": "免税レジでお会計前にご提示ください。"
      },
      "zh-TW": {
        "title": "可開嘉來 Cocokara Fine 免稅10%＋最高7%OFF",
        "subtitle": "澀谷新宿必逛藥妝店，滿額再折3%〜7%",
        "howToUse": "結帳前請向免稅櫃檯出示此即時條碼。"
      },
      "zh-CN": {
        "title": "Cocokara Fine 免税10%＋最高7%OFF 优惠券",
        "subtitle": "松本清同集团药妆店，人气护肤彩妆超全",
        "howToUse": "免税结账前出示本条码与护照。"
      },
      "ko": {
        "title": "코코카라파인 면세 10% + 최대 7% 추가 할인",
        "subtitle": "시부야·신주쿠 인기 드럭스토어 필수 쿠폰",
        "howToUse": "면세 계산대에서 결제 전 바코드를 제시하세요."
      },
      "th": {
        "title": "คูปอง โคโคคาระ ไฟน์ Tax-Free 10% + ลดเพิ่มสูงสุด 7%",
        "subtitle": "ร้านขายยาและสกินแคร์ยอดนิยมในชิบูย่าและชินจูกุ",
        "howToUse": "แสดงหน้าจอคูปองสดนี้พร้อมพาสปอร์ตก่อนชำระเงิน"
      },
      "vi": {
        "title": "Phiếu giảm giá Cocokara Fine Miễn thuế 10% + Giảm đến 7%",
        "subtitle": "Chuỗi nhà thuốc & mỹ phẩm lớn nhất tại Shibuya và Shinjuku",
        "howToUse": "Xuất trình mã vạch trực tiếp cùng hộ chiếu trước khi thanh toán."
      }
    }
  },
  {
    "id": "cpn-satudora",
    "storeId": "satudora",
    "storeNameEn": "SATUDORA (Sapporo Drug)",
    "storeNameJa": "サツドラ（サッポロドラッグストアー）",
    "storeCategory": "drugstore",
    "brandColor": "#009E96",
    "badgeText": "HOKKAIDO & OKINAWA",
    "headlineDiscount": "TAX-FREE 10% + 5% OFF",
    "taxFreePercent": 10,
    "maxExtraDiscountPercent": 5,
    "barcodeValue": "9980054719234",
    "validUntil": "2027-03-31",
    "redemptionCount": 16240,
    "tiers": [
      {
        "minSpendJpy": 5000,
        "extraDiscountPercent": 5,
        "label": "¥5,000+ (excl. tax) → Instant 10% Tax-Free + 5% OFF!"
      }
    ],
    "cashierNoteJa": "店員の方へ：サツドラ外国人観光客向け 免税10%＋5%OFFクーポンです。",
    "terms": [
      "Valid at SATUDORA Tax-Free stores across Hokkaido (Sapporo, Otaru, Hakodate, Asahikawa) and Okinawa."
    ],
    "applicableCategories": [
      "cosmetics",
      "medicine",
      "snacks",
      "daily"
    ],
    "translations": {
      "en": {
        "title": "SATUDORA Sapporo Drug Store Coupon",
        "subtitle": "Low ¥5,000 threshold! Instant 10% Tax-Free + 5% OFF across Hokkaido & Okinawa",
        "howToUse": "Show barcode + passport at SATUDORA Tax-Free register."
      },
      "ja": {
        "title": "サツドラ 免税10%＋5%OFFクーポン",
        "subtitle": "税抜5,000円以上からすぐに5%追加割引！北海道・沖縄で大人気",
        "howToUse": "お会計前に免税レジにてご提示ください。"
      },
      "zh-TW": {
        "title": "札幌藥妝 SATUDORA 免稅10%＋再折5%",
        "subtitle": "低門檻！未稅滿 ¥5,000 立即享5%折扣，北海道與沖繩必備",
        "howToUse": "免稅結帳前出示即時條碼與護照。"
      },
      "zh-CN": {
        "title": "札幌药妆 SATUDORA 免税10%＋额外5%OFF",
        "subtitle": "满5000日元即享额外5%折扣，北海道及冲绳门店通用",
        "howToUse": "免税结账前出示本条码与护照。"
      },
      "ko": {
        "title": "삿포로 드럭스토어(사츠도라) 면세 10% + 5% 추가 할인",
        "subtitle": "5,000엔부터 바로 5% 추가 할인! 홋카이도·오키나와 필수 쿠폰",
        "howToUse": "결제 전 계산대에서 여권과 함께 제시하세요."
      },
      "th": {
        "title": "คูปอง ซัปโปโร ดรักสโตร์ (SATUDORA) Tax-Free 10% + ลดเพิ่ม 5%",
        "subtitle": "ซื้อครบเพียง 5,000 เยนลดเพิ่มทันที 5% ทั่วฮอกไกโดและโอกินาว่า",
        "howToUse": "แสดงหน้าจอนี้พร้อมพาสปอร์ตก่อนคิดเงิน"
      },
      "vi": {
        "title": "Phiếu giảm giá SATUDORA Miễn thuế 10% + Giảm thêm 5%",
        "subtitle": "Ngưỡng thấp chỉ từ ¥5,000 tại Hokkaido và Okinawa",
        "howToUse": "Xuất trình mã vạch cùng hộ chiếu tại quầy miễn thuế."
      }
    }
  },
  {
    "id": "cpn-alpen",
    "storeId": "alpen-sports",
    "storeNameEn": "Alpen TOKYO / Sports Depo",
    "storeNameJa": "アルペン・スポーツデポ",
    "storeCategory": "department",
    "brandColor": "#1E3A8A",
    "badgeText": "SNEAKERS & OUTDOOR",
    "headlineDiscount": "TAX-FREE 10% + 5% OFF",
    "taxFreePercent": 10,
    "maxExtraDiscountPercent": 5,
    "barcodeValue": "9990041827610",
    "validUntil": "2027-03-31",
    "redemptionCount": 12480,
    "tiers": [
      {
        "minSpendJpy": 5500,
        "extraDiscountPercent": 5,
        "label": "¥5,500+ (incl. tax) → 10% Tax-Free + 5% OFF Sneakers, Running & Camping"
      }
    ],
    "cashierNoteJa": "店員の方へ：アルペングループ外国人向け 免税＋5%OFFクーポンです。",
    "terms": [
      "Valid at Alpen TOKYO (Shinjuku), Alpen FUKUOKA, Alpen NAGOYA, Sports Depo, and Golf 5 Tax-Free stores."
    ],
    "applicableCategories": [
      "daily"
    ],
    "translations": {
      "en": {
        "title": "Alpen TOKYO & Sports Depo 5% Extra OFF",
        "subtitle": "Save on Japanese running shoes (ASICS/Mizuno), outdoor gear & golf at Alpen TOKYO Shinjuku",
        "howToUse": "Present this live coupon + passport at Tax-Free register before checkout."
      },
      "ja": {
        "title": "アルペン・スポーツデポ 免税10%＋5%OFF",
        "subtitle": "新宿Alpen TOKYO・ゴルフ5・スポーツデポ全店で利用可能",
        "howToUse": "免税レジでお会計前にご提示ください。"
      },
      "zh-TW": {
        "title": "Alpen TOKYO / Sports Depo 免稅10%＋再折5%",
        "subtitle": "新宿最大運動旗艦店！買 ASICS、美津濃跑鞋與露營裝備必用",
        "howToUse": "免稅結帳前出示此即時條碼畫面。"
      },
      "zh-CN": {
        "title": "Alpen TOKYO 运动户外 免税10%＋额外5%OFF",
        "subtitle": "亚瑟士、美津浓跑鞋与高尔夫露营装备一站式退税折扣",
        "howToUse": "结账前出示条码与护照。"
      },
      "ko": {
        "title": "알펜 도쿄(Alpen TOKYO) 면세 10% + 5% 추가 할인",
        "subtitle": "아식스·미즈노 러닝화, 캠핑, 골프용품 최대 15% 절약",
        "howToUse": "면세 계산대에서 결제 전 바코드를 제시하세요."
      },
      "th": {
        "title": "คูปอง Alpen TOKYO / Sports Depo Tax-Free 10% + ลดเพิ่ม 5%",
        "subtitle": "รองเท้าวิ่ง ASICS/Mizuno อุปกรณ์แคมป์ปิ้ง และกอล์ฟ",
        "howToUse": "แสดงหน้าจอนี้พร้อมพาสปอร์ตก่อนชำระเงิน"
      },
      "vi": {
        "title": "Phiếu giảm giá Alpen TOKYO Miễn thuế 10% + Giảm thêm 5%",
        "subtitle": "Áp dụng cho giày chạy bộ ASICS/Mizuno, đồ thể thao và dã ngoại Nhật",
        "howToUse": "Xuất trình mã vạch cùng hộ chiếu trước khi thanh toán."
      }
    }
  },
  {
    "id": "cpn-laox",
    "storeId": "laox",
    "storeNameEn": "LAOX Duty-Free",
    "storeNameJa": "ラオックス",
    "storeCategory": "department",
    "brandColor": "#B91C1C",
    "badgeText": "SOUVENIRS & WATCHES",
    "headlineDiscount": "TAX-FREE 10% + 8% OFF",
    "taxFreePercent": 10,
    "maxExtraDiscountPercent": 8,
    "barcodeValue": "9995022638419",
    "validUntil": "2027-03-31",
    "redemptionCount": 11320,
    "tiers": [
      {
        "minSpendJpy": 5000,
        "extraDiscountPercent": 8,
        "label": "¥5,000+ (excl. tax) → 10% Tax-Free + 8% OFF Souvenirs, Cosmetics & Watches"
      }
    ],
    "cashierNoteJa": "店員の方へ：ラオックス免税＋AI Pharma特別8%割引クーポンです。",
    "terms": [
      "Valid at LAOX Akihabara Main Store, Shinsaibashi, Dotonbori, and airport branches."
    ],
    "applicableCategories": [
      "cosmetics",
      "snacks",
      "daily",
      "medicine"
    ],
    "translations": {
      "en": {
        "title": "LAOX Akihabara & Dotonbori 10% + 8% OFF",
        "subtitle": "Japan’s largest duty-free souvenir chain — Made-in-Japan watches, thermoses & snacks",
        "howToUse": "Show barcode + passport at LAOX Tax-Free checkout."
      },
      "ja": {
        "title": "ラオックス 免税10%＋8%OFFクーポン",
        "subtitle": "秋葉原本店・道頓堀店などで使える特別クーポン",
        "howToUse": "お会計前にレジにてバーコードをご提示ください。"
      },
      "zh-TW": {
        "title": "LAOX 樂購仕 免稅10%＋超值8%OFF",
        "subtitle": "秋葉原與道頓堀旗艦店！日本製手錶、保溫瓶與伴手禮一次購足",
        "howToUse": "結帳前向店員出示即時條碼與護照。"
      },
      "zh-CN": {
        "title": "LAOX 乐购仕 免税10%＋8%OFF 优惠券",
        "subtitle": "秋叶原、道顿堀免税旗舰店，手信家电腕表立享叠加优惠",
        "howToUse": "免税结账前出示本条码与护照。"
      },
      "ko": {
        "title": "라옥스(LAOX) 면세 10% + 8% 추가 할인",
        "subtitle": "아키하바라·도톤보리 면세점 기념품·시계·보온병 할인",
        "howToUse": "결제 전 바코드와 여권을 함께 제시하세요."
      },
      "th": {
        "title": "คูปอง LAOX Duty-Free Tax-Free 10% + ลดเพิ่ม 8%",
        "subtitle": "ช้อปของฝาก นาฬิกา และกระติกน้ำญี่ปุ่นที่อากิฮาบาระและโดทงโบริ",
        "howToUse": "แสดงหน้าจอนี้พร้อมพาสปอร์ตที่แคชเชียร์"
      },
      "vi": {
        "title": "Phiếu giảm giá LAOX Miễn thuế 10% + Giảm thêm 8%",
        "subtitle": "Chuỗi cửa hàng miễn thuế nổi tiếng tại Akihabara & Dotonbori",
        "howToUse": "Đưa mã vạch này cùng hộ chiếu khi thanh toán."
      }
    }
  }
];
