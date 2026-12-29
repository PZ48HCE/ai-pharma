import { SupportedLanguage } from '../types/product';

export interface UiStrings {
  subtitle: string;
  tabs: {
    home: string;
    coupons: string;
    scan: string;
    column: string;
    myPage: string;
  };
  scanner: {
    alignHint: string;
    manualEntry: string;
    labelOcr: string;
    sampleCodes: string;
    flash: string;
    flashOn: string;
    flip: string;
    supportedFormats: string;
  };
  detail: {
    overview: string;
    ingredients: string;
    usage: string;
    reviews: string;
    wantToBuy: string;
    inShoppingList: string;
    proxyBuy: string;
    writeReview: string;
    taxFreeHint: string;
    personalAllergyAlert: string;
  };
  rankings: {
    searchPlaceholder: string;
    safeForMe: string;
    all: string;
    cosmetics: string;
    snacks: string;
    medicine: string;
    beverages: string;
    daily: string;
  };
}

const EN_STRINGS: UiStrings = {
  subtitle: 'Global OTC Medicine, Japan Food & Barcode AI',
  tabs: {
    home: 'Home',
    coupons: 'Coupons',
    scan: 'Scan',
    column: 'Catalog',
    myPage: 'My Page',
  },
  scanner: {
    alignHint: 'Point camera at any Japan or global OTC medicine/food barcode',
    manualEntry: 'Enter JAN/UPC',
    labelOcr: 'Label OCR',
    sampleCodes: '110 Real Codes',
    flash: 'Flash',
    flashOn: 'Flash On',
    flip: 'Flip',
    supportedFormats: 'JAN-13 / EAN-13 / UPC / QR + AI Label OCR',
  },
  detail: {
    overview: 'Details',
    ingredients: 'Ingredients',
    usage: 'Dosage / Use',
    reviews: 'Reviews',
    wantToBuy: 'Want to Buy',
    inShoppingList: 'In List',
    proxyBuy: 'AI Pharma Buy',
    writeReview: 'Write Review',
    taxFreeHint: 'Tax-Free Est.',
    personalAllergyAlert: 'PERSONAL ALLERGY ALERT',
  },
  rankings: {
    searchPlaceholder: 'Search OTC medicine, symptom, food, or JAN...',
    safeForMe: 'Safe for my allergies',
    all: 'All',
    cosmetics: 'Cosmetics',
    snacks: 'Food & Snacks',
    medicine: 'OTC Medicine',
    beverages: 'Drinks',
    daily: 'Daily & Hobby',
  },
};

export const UI_STRINGS: Record<SupportedLanguage, UiStrings> = {
  en: EN_STRINGS,
  ne: {
    subtitle: 'जापानी औषधि, खाना र बारकोड AI गाइड',
    tabs: { home: 'गृहपृष्ठ', coupons: 'कुपन', scan: 'स्क्यान', column: 'औषधि र खाना', myPage: 'मेरो पेज' },
    scanner: {
      alignHint: 'जापानी औषधि वा खानाको JAN बारकोड फ्रेमभित्र राख्नुहोस्',
      manualEntry: 'JAN लेख्नुहोस्',
      labelOcr: 'लेबल OCR',
      sampleCodes: '५३ वास्तविक JAN',
      flash: 'फ्ल्यास',
      flashOn: 'फ्ल्यास अन',
      flip: 'क्यामेरा बदल्नुहोस्',
      supportedFormats: 'JAN-13 / EAN-13 / UPC / QR + फोटो लेबल OCR',
    },
    detail: {
      overview: 'विवरण',
      ingredients: 'तत्त्व / सामग्री',
      usage: 'मात्रा / प्रयोग',
      reviews: 'समीक्षा',
      wantToBuy: 'किन्ने सूचीमा थप्नुहोस्',
      inShoppingList: 'सूचीमा छ',
      proxyBuy: 'AI Pharma बाट किन्नुहोस्',
      writeReview: 'समीक्षा लेख्नुहोस्',
      taxFreeHint: 'कर-मुक्त अनुमान',
      personalAllergyAlert: 'व्यक्तिगत एलर्जी चेतावनी',
    },
    rankings: {
      searchPlaceholder: 'जापानी औषधि, लक्षण, खाना वा JAN खोज्नुहोस्...',
      safeForMe: 'मेरो एलर्जी बाहेक',
      all: 'सबै',
      cosmetics: 'सौन्दर्य',
      snacks: 'खाना र खाजा',
      medicine: 'जापानी औषधि',
      beverages: 'पेय पदार्थ',
      daily: 'दैनिक सामग्री',
    },
  },
  ja: {
    subtitle: '日本市販薬・食品バーコードAI案内',
    tabs: { home: 'ホーム', coupons: 'クーポン', scan: 'スキャン', column: '一覧・ガイド', myPage: 'マイページ' },
    scanner: {
      alignHint: '医薬品や食品のJANバーコードを枠内に合わせてください',
      manualEntry: 'JAN入力',
      labelOcr: 'ラベルOCR',
      sampleCodes: '実商品53選',
      flash: 'ライト',
      flashOn: '点灯中',
      flip: '切替',
      supportedFormats: 'JAN-13 / EAN-13 / UPC / 写真ラベルOCR対応',
    },
    detail: {
      overview: '詳細・効能',
      ingredients: '有効成分・原料',
      usage: '用法・使い方',
      reviews: '口コミ',
      wantToBuy: '買いたいリスト',
      inShoppingList: 'リスト済',
      proxyBuy: 'AI Pharma購入',
      writeReview: '口コミを書く',
      taxFreeHint: '免税目安',
      personalAllergyAlert: '設定済みアレルゲン検出',
    },
    rankings: {
      searchPlaceholder: '市販薬・症状・食品・JANコードを検索...',
      safeForMe: 'アレルゲン除外',
      all: 'すべて',
      cosmetics: 'コスメ',
      snacks: '食品・菓子',
      medicine: '市販薬OTC',
      beverages: '飲料',
      daily: '日用品・ホビー',
    },
  },
  'zh-TW': {
    subtitle: '日本成藥・食品條碼 AI 翻譯藥師',
    tabs: { home: '首頁', coupons: '優惠券', scan: '掃描', column: '藥品食品榜', myPage: '我的頁面' },
    scanner: {
      alignHint: '請將日本藥品或食品條碼對準掃描框',
      manualEntry: '輸入條碼',
      labelOcr: '拍照翻譯',
      sampleCodes: '53款實品碼',
      flash: '手電筒',
      flashOn: '已開啟',
      flip: '翻轉',
      supportedFormats: '支援 JAN-13 / EAN-13 / UPC 與包裝照片 OCR',
    },
    detail: {
      overview: '藥品/詳情',
      ingredients: '成分與原料',
      usage: '用法與劑量',
      reviews: '評價',
      wantToBuy: '加入購物清單',
      inShoppingList: '已加入清單',
      proxyBuy: 'AI Pharma 代購',
      writeReview: '撰寫評價',
      taxFreeHint: '免稅參考價',
      personalAllergyAlert: '個人過敏原警示',
    },
    rankings: {
      searchPlaceholder: '搜尋日本成藥、症狀、零食或 JAN 條碼...',
      safeForMe: '排除我的過敏原',
      all: '全部',
      cosmetics: '美妝保養',
      snacks: '零食食品',
      medicine: '日本成藥OTC',
      beverages: '飲料',
      daily: '日用與卡牌',
    },
  },
  'zh-CN': {
    subtitle: '日本常备药・食品扫码 AI 药师',
    tabs: { home: '首页', coupons: '优惠券', scan: '扫码', column: '药品食品榜', myPage: '我的' },
    scanner: {
      alignHint: '请将日本药品或食品条形码对准框内',
      manualEntry: '输入条码',
      labelOcr: '拍照翻译',
      sampleCodes: '53款真品码',
      flash: '闪光灯',
      flashOn: '已开启',
      flip: '切换',
      supportedFormats: '支持 JAN-13 / EAN-13 / UPC 及照片标签 OCR',
    },
    detail: {
      overview: '详情/功效',
      ingredients: '成分与配料',
      usage: '用法用量',
      reviews: '评价',
      wantToBuy: '加入购物清单',
      inShoppingList: '已在清单',
      proxyBuy: 'AI Pharma 代购',
      writeReview: '写评价',
      taxFreeHint: '免税参考价',
      personalAllergyAlert: '个人过敏原警告',
    },
    rankings: {
      searchPlaceholder: '搜索日本药品、症状、零食或JAN条码...',
      safeForMe: '过滤我的过敏原',
      all: '全部',
      cosmetics: '美妆护肤',
      snacks: '零食食品',
      medicine: '日本常备药',
      beverages: '饮品',
      daily: '日用潮玩',
    },
  },
  ko: {
    subtitle: '일본 상비약・식품 바코드 AI 가이드',
    tabs: { home: '홈', coupons: '쿠폰', scan: '스캔', column: '의약·식품', myPage: '마이페이지' },
    scanner: {
      alignHint: '일본 의약품·식품 바코드를 프레임에 맞춰주세요',
      manualEntry: 'JAN 입력',
      labelOcr: '라벨 OCR',
      sampleCodes: '실제 JAN 53종',
      flash: '플래시',
      flashOn: '켜짐',
      flip: '전환',
      supportedFormats: 'JAN-13 / EAN-13 / UPC 및 라벨 사진 OCR 지원',
    },
    detail: {
      overview: '상세·효능',
      ingredients: '유효성분·원료',
      usage: '용법·사용법',
      reviews: '리뷰',
      wantToBuy: '쇼핑 리스트 추가',
      inShoppingList: '리스트 저장됨',
      proxyBuy: 'AI Pharma 구매',
      writeReview: '리뷰 작성',
      taxFreeHint: '면세 예상가',
      personalAllergyAlert: '개인 알레르기 경고',
    },
    rankings: {
      searchPlaceholder: '일본 의약품, 증상, 식품, JAN 코드 검색...',
      safeForMe: '내 알레르기 제외',
      all: '전체',
      cosmetics: '화장품',
      snacks: '과자·식품',
      medicine: '일본 의약품',
      beverages: '음료',
      daily: '생활·하비',
    },
  },
  th: {
    subtitle: 'AI สแกนยาญี่ปุ่น อาหาร และคูปองส่วนลด',
    tabs: { home: 'หน้าหลัก', coupons: 'คูปอง', scan: 'สแกน', column: 'ยา & อาหาร', myPage: 'ของฉัน' },
    scanner: {
      alignHint: 'ส่องกล้องไปที่บาร์โค้ดยาหรืออาหารญี่ปุ่น',
      manualEntry: 'พิมพ์โค้ด',
      labelOcr: 'แปลฉลาก',
      sampleCodes: '53 รหัสจริง',
      flash: 'แฟลช',
      flashOn: 'เปิดอยู่',
      flip: 'สลับกล้อง',
      supportedFormats: 'รองรับ JAN-13 / EAN-13 / UPC และ OCR ฉลาก',
    },
    detail: {
      overview: 'ข้อมูลยา/สินค้า',
      ingredients: 'ตัวยา/ส่วนผสม',
      usage: 'ขนาดยา/วิธีใช้',
      reviews: 'รีวิว',
      wantToBuy: 'เพิ่มในรายการซื้อ',
      inShoppingList: 'อยู่ในรายการ',
      proxyBuy: 'AI Pharma ฝากซื้อ',
      writeReview: 'เขียนรีวิว',
      taxFreeHint: 'ราคาปลอดภาษี',
      personalAllergyAlert: 'แจ้งเตือนสารก่อภูมิแพ้ของคุณ',
    },
    rankings: {
      searchPlaceholder: 'ค้นหายาญี่ปุ่น อาการ ขนม อาหาร หรือรหัส JAN...',
      safeForMe: 'ปลอดภัยจากภูมิแพ้ฉัน',
      all: 'ทั้งหมด',
      cosmetics: 'ความงาม',
      snacks: 'อาหาร/ขนม',
      medicine: 'ยาญี่ปุ่น OTC',
      beverages: 'เครื่องดื่ม',
      daily: 'ของใช้/การ์ด',
    },
  },
  vi: {
    subtitle: 'Trợ lý AI quét thuốc OTC & thực phẩm Nhật',
    tabs: { home: 'Trang chủ', coupons: 'Ưu đãi', scan: 'Quét mã', column: 'Thuốc & Đồ ăn', myPage: 'Của tôi' },
    scanner: {
      alignHint: 'Hướng camera vào mã vạch thuốc hoặc thực phẩm Nhật',
      manualEntry: 'Nhập JAN',
      labelOcr: 'Dịch nhãn',
      sampleCodes: '53 mã thực',
      flash: 'Đèn flash',
      flashOn: 'Đang bật',
      flip: 'Đổi cam',
      supportedFormats: 'Hỗ trợ JAN-13 / EAN-13 / UPC & OCR ảnh nhãn',
    },
    detail: {
      overview: 'Chi tiết',
      ingredients: 'Hoạt chất',
      usage: 'Liều dùng',
      reviews: 'Đánh giá',
      wantToBuy: 'Thêm DS mua',
      inShoppingList: 'Trong DS',
      proxyBuy: 'AI Pharma mua hộ',
      writeReview: 'Viết đánh giá',
      taxFreeHint: 'Giá miễn thuế',
      personalAllergyAlert: 'CẢNH BÁO DỊ ỨNG CÁ NHÂN',
    },
    rankings: {
      searchPlaceholder: 'Tìm thuốc OTC, triệu chứng, đồ ăn, mã JAN...',
      safeForMe: 'An toàn dị ứng',
      all: 'Tất cả',
      cosmetics: 'Mỹ phẩm',
      snacks: 'Đồ ăn & Bánh',
      medicine: 'Thuốc OTC Nhật',
      beverages: 'Đồ uống',
      daily: 'Gia dụng',
    },
  },
  hi: {
    subtitle: 'ग्लोबल OTC दवा, जापानी भोजन और बारकोड AI',
    tabs: { home: 'होम', coupons: 'कूपन', scan: 'स्कैन', column: 'कैटलॉग', myPage: 'मेरा पेज' },
    scanner: {
      alignHint: 'किसी भी दवा या भोजन के बारकोड पर कैमरा रखें',
      manualEntry: 'कोड लिखें',
      labelOcr: 'लेबल OCR',
      sampleCodes: '110 असली कोड',
      flash: 'फ्लैश',
      flashOn: 'फ्लैश चालू',
      flip: 'कैमरा बदलें',
      supportedFormats: 'JAN-13 / EAN-13 / UPC / QR + OpenFDA + OCR',
    },
    detail: {
      overview: 'विवरण',
      ingredients: 'तत्व / सामग्री',
      usage: 'खुराक / उपयोग',
      reviews: 'समीक्षा',
      wantToBuy: 'खरीदने की सूची',
      inShoppingList: 'सूची में है',
      proxyBuy: 'AI Pharma खरीदें',
      writeReview: 'समीक्षा लिखें',
      taxFreeHint: 'टैक्स-फ्री अनुमान',
      personalAllergyAlert: 'व्यक्तिगत एलर्जी चेतावनी',
    },
    rankings: {
      searchPlaceholder: 'दवा, लक्षण, देश, भोजन या बारकोड खोजें...',
      safeForMe: 'मेरी एलर्जी से सुरक्षित',
      all: 'सभी',
      cosmetics: 'कॉस्मेटिक्स',
      snacks: 'खाना / स्नैक्स',
      medicine: 'OTC दवाएं',
      beverages: 'पेय',
      daily: 'दैनिक',
    },
  },
  fr: {
    subtitle: 'Médicaments OTC Mondiaux, Japon & Scanner IA',
    tabs: { home: 'Accueil', coupons: 'Coupons', scan: 'Scanner', column: 'Catalogue', myPage: 'Profil' },
    scanner: {
      alignHint: 'Pointez la caméra sur un code-barres médicament ou aliment',
      manualEntry: 'Saisir code',
      labelOcr: 'OCR Étiquette',
      sampleCodes: '110 Codes Réels',
      flash: 'Flash',
      flashOn: 'Flash actif',
      flip: 'Pivoter',
      supportedFormats: 'JAN-13 / EAN-13 / UPC / QR + OpenFDA + OCR',
    },
    detail: {
      overview: 'Détails',
      ingredients: 'Ingrédients',
      usage: 'Posologie',
      reviews: 'Avis',
      wantToBuy: 'Ajouter liste',
      inShoppingList: 'Dans liste',
      proxyBuy: 'Achat AI Pharma',
      writeReview: 'Écrire un avis',
      taxFreeHint: 'Est. Détaxe',
      personalAllergyAlert: 'ALERTE ALLERGIE PERSONNELLE',
    },
    rankings: {
      searchPlaceholder: 'Chercher médicament, symptôme, pays ou code...',
      safeForMe: 'Sans mes allergènes',
      all: 'Tous',
      cosmetics: 'Beauté',
      snacks: 'Aliments',
      medicine: 'Médicaments OTC',
      beverages: 'Boissons',
      daily: 'Quotidien',
    },
  },
  es: {
    subtitle: 'Medicamentos OTC Globales, Japón y Escáner IA',
    tabs: { home: 'Inicio', coupons: 'Cupones', scan: 'Escanear', column: 'Catálogo', myPage: 'Mi Perfil' },
    scanner: {
      alignHint: 'Apunta la cámara al código de barras del producto',
      manualEntry: 'Ingresar código',
      labelOcr: 'OCR Etiqueta',
      sampleCodes: '110 Códigos',
      flash: 'Flash',
      flashOn: 'Flash activo',
      flip: 'Voltear',
      supportedFormats: 'JAN-13 / EAN-13 / UPC / QR + OpenFDA + OCR',
    },
    detail: {
      overview: 'Detalles',
      ingredients: 'Ingredientes',
      usage: 'Dosis / Uso',
      reviews: 'Reseñas',
      wantToBuy: 'Lista de compra',
      inShoppingList: 'En lista',
      proxyBuy: 'Compra AI Pharma',
      writeReview: 'Escribir reseña',
      taxFreeHint: 'Est. Tax-Free',
      personalAllergyAlert: 'ALERTA DE ALERGIA PERSONAL',
    },
    rankings: {
      searchPlaceholder: 'Buscar medicina, síntoma, país o código...',
      safeForMe: 'Seguro para alergias',
      all: 'Todos',
      cosmetics: 'Cosmética',
      snacks: 'Comida',
      medicine: 'Medicinas OTC',
      beverages: 'Bebidas',
      daily: 'Diario',
    },
  },
  de: {
    subtitle: 'Globale OTC-Arzneien, Japan-Food & KI-Scanner',
    tabs: { home: 'Start', coupons: 'Coupons', scan: 'Scannen', column: 'Katalog', myPage: 'Mein Profil' },
    scanner: {
      alignHint: 'Kamera auf einen Medikamenten- oder Produkt-Barcode richten',
      manualEntry: 'Code eingeben',
      labelOcr: 'Etikett-OCR',
      sampleCodes: '110 Echte Codes',
      flash: 'Blitz',
      flashOn: 'Blitz an',
      flip: 'Wechseln',
      supportedFormats: 'JAN-13 / EAN-13 / UPC / QR + OpenFDA + OCR',
    },
    detail: {
      overview: 'Details',
      ingredients: 'Wirkstoffe',
      usage: 'Dosierung',
      reviews: 'Bewertungen',
      wantToBuy: 'Merken',
      inShoppingList: 'Auf Liste',
      proxyBuy: 'AI Pharma Kauf',
      writeReview: 'Bewerten',
      taxFreeHint: 'Tax-Free ca.',
      personalAllergyAlert: 'PERSÖNLICHE ALLERGIEWARNUNG',
    },
    rankings: {
      searchPlaceholder: 'Arznei, Symptom, Land, Food oder Barcode suchen...',
      safeForMe: 'Ohne meine Allergene',
      all: 'Alle',
      cosmetics: 'Kosmetik',
      snacks: 'Snacks & Food',
      medicine: 'OTC-Arznei',
      beverages: 'Getränke',
      daily: 'Alltag',
    },
  },
};
