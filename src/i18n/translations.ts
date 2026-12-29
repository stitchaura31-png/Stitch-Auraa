export type LocaleCode =
  | 'en'
  | 'en-GB'
  | 'en-AU'
  | 'el'
  | 'ro'
  | 'ru'
  | 'sr'
  | 'ar'
  | 'ur';

export interface LocaleDefinition {
  code: LocaleCode;
  label: string;
  nativeLabel: string;
  dir: 'ltr' | 'rtl';
  /** Flags machine-prepared translations so reviewers verify religious/liturgical wording. */
  needsHumanReview: boolean;
}

/**
 * Extensible world-language registry.
 * Add any new language by appending a LocaleDefinition here and a partial or full
 * dictionary entry in TRANSLATIONS below (missing keys fall back safely to English).
 */
export const SUPPORTED_LOCALES: LocaleDefinition[] = [
  { code: 'en', label: 'English', nativeLabel: 'English', dir: 'ltr', needsHumanReview: false },
  { code: 'en-GB', label: 'English (UK)', nativeLabel: 'English (UK)', dir: 'ltr', needsHumanReview: false },
  { code: 'en-AU', label: 'English (Australia)', nativeLabel: 'English (AU)', dir: 'ltr', needsHumanReview: false },
  { code: 'el', label: 'Greek', nativeLabel: 'Ελληνικά', dir: 'ltr', needsHumanReview: true },
  { code: 'ro', label: 'Romanian', nativeLabel: 'Română', dir: 'ltr', needsHumanReview: true },
  { code: 'ru', label: 'Russian', nativeLabel: 'Русский', dir: 'ltr', needsHumanReview: true },
  { code: 'sr', label: 'Serbian', nativeLabel: 'Српски', dir: 'ltr', needsHumanReview: true },
  { code: 'ar', label: 'Arabic', nativeLabel: 'العربية', dir: 'rtl', needsHumanReview: true },
  { code: 'ur', label: 'Urdu', nativeLabel: 'اردو', dir: 'rtl', needsHumanReview: true },
];

export interface TranslationStrings {
  navHome: string;
  navProducts: string;
  navCustomDesign: string;
  navSizeGuide: string;
  navContact: string;
  navOrderTracking: string;
  cart: string;
  languageLabel: string;
  exploreVestments: string;
  askCustomDesign: string;
  perkShipping: string;
  perkCurrency: string;
  perkBespoke: string;
  varietiesHeading: string;
  varietiesSub: string;
  viewFullCatalog: string;
  selectedPiecesHeading: string;
  selectedPiecesSub: string;
  browseFullCatalog: string;
  footerCollection: string;
  footerAtelier: string;
  footerPolicies: string;
  footerShipping: string;
  footerReturns: string;
  footerPrivacy: string;
  footerTerms: string;
  footerTagline: string;
  footerCopyright: string;
  reviewNotice: string;
  supportButtonLabel: string;
  supportTitle: string;
  supportSubtitle: string;
  supportWelcome: string;
  supportPlaceholder: string;
  supportSend: string;
  supportThinking: string;
  supportHandoffBtn: string;
  supportHandoffTitle: string;
  supportHandoffName: string;
  supportHandoffEmail: string;
  supportHandoffNote: string;
  supportHandoffSubmit: string;
  supportHandoffCancel: string;
  supportHandoffDone: string;
  supportError: string;
}

const EN_STRINGS: TranslationStrings = {
  navHome: 'Home',
  navProducts: 'Products',
  navCustomDesign: 'Custom Design',
  navSizeGuide: 'Size Guide',
  navContact: 'Contact',
  navOrderTracking: 'Order Tracking',
  cart: 'Cart',
  languageLabel: 'Language',
  exploreVestments: 'Explore Vestments',
  askCustomDesign: 'Ask for a custom design',
  perkShipping: 'International shipping',
  perkCurrency: 'Prices in EUR',
  perkBespoke: 'Bespoke tailoring available',
  varietiesHeading: 'Varieties',
  varietiesSub: 'Every section from the Stitch Auraa catalog. Select a category to view its designs and prices.',
  viewFullCatalog: 'View full catalog',
  selectedPiecesHeading: 'Selected Pieces',
  selectedPiecesSub: 'A glimpse across priest vestments, deacon sets, holy shrouds, and processional flags.',
  browseFullCatalog: 'Browse full catalog',
  footerCollection: 'Collection',
  footerAtelier: 'Atelier',
  footerPolicies: 'Policies',
  footerShipping: 'Shipping',
  footerReturns: 'Returns',
  footerPrivacy: 'Privacy Policy',
  footerTerms: 'Terms of Service',
  footerTagline: 'International orders & bespoke vestments',
  footerCopyright: 'All catalog prices listed in Euro (EUR).',
  reviewNotice: '',
  supportButtonLabel: 'Ask Support',
  supportTitle: 'Stitch Auraa Support',
  supportSubtitle: 'Answers based on our real catalog, sizing & order policies',
  supportWelcome:
    'Hello. Ask me about any catalog item code, price in Euro, sizing measurements, custom designs, or order tracking.',
  supportPlaceholder: 'Type your question…',
  supportSend: 'Send',
  supportThinking: 'Checking catalog…',
  supportHandoffBtn: 'Email our studio directly',
  supportHandoffTitle: 'Send question to Stitch Auraa',
  supportHandoffName: 'Your name',
  supportHandoffEmail: 'Your email',
  supportHandoffNote: 'Your question',
  supportHandoffSubmit: 'Send email',
  supportHandoffCancel: 'Back to chat',
  supportHandoffDone: 'Your inquiry has been noted. You can also message us on WhatsApp at +92 3336 343580.',
  supportError: 'Support assistant is temporarily unavailable. Please email stitchaura31@gmail.com or message us on WhatsApp at +92 3336 343580.',
};

export const TRANSLATIONS: Record<LocaleCode, Partial<TranslationStrings>> = {
  en: EN_STRINGS,
  'en-GB': {
    ...EN_STRINGS,
    footerCopyright: 'All catalogue prices listed in Euro (EUR).',
    varietiesSub: 'Every section from the Stitch Auraa catalogue. Select a category to view its designs and prices.',
    viewFullCatalog: 'View full catalogue',
    browseFullCatalog: 'Browse full catalogue',
    supportSubtitle: 'Answers based on our real catalogue, sizing & order policies',
    supportWelcome: 'Hello. Ask me about any catalogue item code, price in Euro, sizing measurements, custom designs, or order tracking.',
  },
  'en-AU': {
    ...EN_STRINGS,
    footerCopyright: 'All catalogue prices listed in Euro (EUR).',
    varietiesSub: 'Every section from the Stitch Auraa catalogue. Select a category to view its designs and prices.',
    viewFullCatalog: 'View full catalogue',
    browseFullCatalog: 'Browse full catalogue',
    supportSubtitle: 'Answers based on our real catalogue, sizing & order policies',
    supportWelcome: 'Hello. Ask me about any catalogue item code, price in Euro, sizing measurements, custom designs, or order tracking.',
  },
  el: {
    navHome: 'Αρχική',
    navProducts: 'Προϊόντα',
    navCustomDesign: 'Ειδική Παραγγελία',
    navSizeGuide: 'Οδηγός Μεγεθών',
    navContact: 'Επικοινωνία',
    navOrderTracking: 'Παρακολούθηση Παραγγελίας',
    cart: 'Καλάθι',
    languageLabel: 'Γλώσσα',
    exploreVestments: 'Δείτε τα Άμφια',
    askCustomDesign: 'Ζητήστε ειδικό σχέδιο',
    perkShipping: 'Διεθνής αποστολή',
    perkCurrency: 'Τιμές σε EUR',
    perkBespoke: 'Ραφή κατά παραγγελία',
    varietiesHeading: 'Κατηγορίες',
    varietiesSub: 'Όλες οι ενότητες του καταλόγου Stitch Auraa. Επιλέξτε κατηγορία για να δείτε σχέδια και τιμές.',
    viewFullCatalog: 'Πλήρης κατάλογος',
    selectedPiecesHeading: 'Επιλεγμένα Κομμάτια',
    selectedPiecesSub: 'Μια ματιά σε ιερατικά άμφια, διακονικές στολές, επιτάφιους και λάβαρα.',
    browseFullCatalog: 'Περιήγηση στον κατάλογο',
    footerCollection: 'Συλλογή',
    footerAtelier: 'Εργαστήριο',
    footerPolicies: 'Πολιτικές',
    footerShipping: 'Αποστολές',
    footerReturns: 'Επιστροφές',
    footerPrivacy: 'Πολιτική Απορρήτου',
    footerTerms: 'Όροι Χρήσης',
    footerTagline: 'Διεθνείς παραγγελίες & ειδικές ραφές',
    footerCopyright: 'Όλες οι τιμές καταλόγου αναγράφονται σε Ευρώ (EUR).',
    reviewNotice: 'Αυτόματη μετάφραση — οι λειτουργικοί και εκκλησιαστικοί όροι υπόκεινται σε ανθρώπινο έλεγχο.',
    supportButtonLabel: 'Βοήθεια',
    supportTitle: 'Υποστήριξη Stitch Auraa',
    supportSubtitle: 'Απαντήσεις βάσει του πραγματικού καταλόγου μας',
    supportWelcome: 'Χαίρετε. Ρωτήστε με για κωδικούς προϊόντων, τιμές σε Ευρώ, μετρήσεις, ειδικά σχέδια ή παρακολούθηση παραγγελίας.',
    supportPlaceholder: 'Γράψτε την ερώτησή σας…',
    supportSend: 'Αποστολή',
    supportThinking: 'Έλεγχος καταλόγου…',
    supportHandoffBtn: 'Στείλτε email απευθείας',
    supportHandoffTitle: 'Αποστολή ερωτήματος στο Stitch Auraa',
    supportHandoffName: 'Το όνομά σας',
    supportHandoffEmail: 'Το email σας',
    supportHandoffNote: 'Η ερώτησή σας',
    supportHandoffSubmit: 'Αποστολή email',
    supportHandoffCancel: 'Επιστροφή στη συνομιλία',
    supportHandoffDone: 'Το μήνυμά σας καταχωρήθηκε. Μπορείτε επίσης να επικοινωνήσετε στο WhatsApp: +92 3336 343580.',
    supportError: 'Ο βοηθός δεν είναι προσωρινά διαθέσιμος. Γράψτε στο stitchaura31@gmail.com ή στο WhatsApp: +92 3336 343580.',
  },
  ro: {
    navHome: 'Acasă',
    navProducts: 'Produse',
    navCustomDesign: 'Comandă Personalizată',
    navSizeGuide: 'Ghid Mărimi',
    navContact: 'Contact',
    navOrderTracking: 'Urmărire Comandă',
    cart: 'Coș',
    languageLabel: 'Limbă',
    exploreVestments: 'Explorează Veșmintele',
    askCustomDesign: 'Solicită un design personalizat',
    perkShipping: 'Livrare internațională',
    perkCurrency: 'Prețuri în EUR',
    perkBespoke: 'Croitorie la comandă',
    varietiesHeading: 'Categorii',
    varietiesSub: 'Toate secțiunile din catalogul Stitch Auraa. Alegeți o categorie pentru a vedea modelele și prețurile.',
    viewFullCatalog: 'Vezi catalogul complet',
    selectedPiecesHeading: 'Piese Selectate',
    selectedPiecesSub: 'O selecție de veșminte preoțești, diaconești, epitaful și prapuri.',
    browseFullCatalog: 'Răsfoiește catalogul',
    footerCollection: 'Colecție',
    footerAtelier: 'Atelier',
    footerPolicies: 'Politici',
    footerShipping: 'Livrare',
    footerReturns: 'Returnări',
    footerPrivacy: 'Confidențialitate',
    footerTerms: 'Termeni și Condiții',
    footerTagline: 'Comenzi internaționale și veșminte personalizate',
    footerCopyright: 'Toate prețurile din catalog sunt în Euro (EUR).',
    reviewNotice: 'Traducere automată — termenii liturgici și religioși sunt marcați pentru verificare umană.',
    supportButtonLabel: 'Suport',
    supportTitle: 'Suport Stitch Auraa',
    supportSubtitle: 'Răspunsuri din catalogul nostru real',
    supportWelcome: 'Bună ziua. Întrebați-mă despre coduri de produse, prețuri în Euro, mărimi, comenzi personalizate sau statusul comenzii.',
    supportPlaceholder: 'Scrieți întrebarea…',
    supportSend: 'Trimite',
    supportThinking: 'Se verifică catalogul…',
    supportHandoffBtn: 'Trimite email direct atelierului',
    supportHandoffTitle: 'Trimite întrebarea către Stitch Auraa',
    supportHandoffName: 'Numele dvs.',
    supportHandoffEmail: 'Adresa de email',
    supportHandoffNote: 'Întrebarea dvs.',
    supportHandoffSubmit: 'Trimite email',
    supportHandoffCancel: 'Înapoi la chat',
    supportHandoffDone: 'Solicitarea a fost transmisă. Ne puteți contacta și pe WhatsApp la +92 3336 343580.',
    supportError: 'Asistentul este temporar indisponibil. Scrieți la stitchaura31@gmail.com sau pe WhatsApp: +92 3336 343580.',
  },
  ru: {
    navHome: 'Главная',
    navProducts: 'Каталог',
    navCustomDesign: 'Индивидуальный заказ',
    navSizeGuide: 'Таблица размеров',
    navContact: 'Контакты',
    navOrderTracking: 'Статус заказа',
    cart: 'Корзина',
    languageLabel: 'Язык',
    exploreVestments: 'Смотреть облачения',
    askCustomDesign: 'Заказать свой дизайн',
    perkShipping: 'Международная доставка',
    perkCurrency: 'Цены в EUR',
    perkBespoke: 'Пошив на заказ',
    varietiesHeading: 'Категории',
    varietiesSub: 'Все разделы каталога Stitch Auraa. Выберите категорию для просмотра моделей и цен.',
    viewFullCatalog: 'Весь каталог',
    selectedPiecesHeading: 'Избранные изделия',
    selectedPiecesSub: 'Иерейские и диаконские облачения, плащаницы и хоругви.',
    browseFullCatalog: 'Открыть каталог',
    footerCollection: 'Коллекция',
    footerAtelier: 'Мастерская',
    footerPolicies: 'Информация',
    footerShipping: 'Доставка',
    footerReturns: 'Возврат',
    footerPrivacy: 'Конфиденциальность',
    footerTerms: 'Условия использования',
    footerTagline: 'Международные заказы и пошив на заказ',
    footerCopyright: 'Все цены в каталоге указаны в евро (EUR).',
    reviewNotice: 'Машинный перевод — церковные и литургические термины отмечены для проверки специалистом.',
    supportButtonLabel: 'Поддержка',
    supportTitle: 'Поддержка Stitch Auraa',
    supportSubtitle: 'Ответы на основе реального каталога',
    supportWelcome: 'Здравствуйте. Спросите об артикуле, цене в евро, размерах, индивидуальном заказе или статусе заказа.',
    supportPlaceholder: 'Введите ваш вопрос…',
    supportSend: 'Отправить',
    supportThinking: 'Проверяем каталог…',
    supportHandoffBtn: 'Написать мастерской по email',
    supportHandoffTitle: 'Отправить вопрос в Stitch Auraa',
    supportHandoffName: 'Ваше имя',
    supportHandoffEmail: 'Ваш email',
    supportHandoffNote: 'Ваш вопрос',
    supportHandoffSubmit: 'Отправить email',
    supportHandoffCancel: 'Назад в чат',
    supportHandoffDone: 'Ваш запрос получен. Также можно написать в WhatsApp: +92 3336 343580.',
    supportError: 'Поддержка временно недоступна. Напишите на stitchaura31@gmail.com или в WhatsApp: +92 3336 343580.',
  },
  sr: {
    navHome: 'Почетна',
    navProducts: 'Производи',
    navCustomDesign: 'Посебна наруџбина',
    navSizeGuide: 'Водич за величине',
    navContact: 'Контакт',
    navOrderTracking: 'Праћење наруџбине',
    cart: 'Корпа',
    languageLabel: 'Језик',
    exploreVestments: 'Погледајте одежде',
    askCustomDesign: 'Затражите посебан дизајн',
    perkShipping: 'Међународна достава',
    perkCurrency: 'Цене у EUR',
    perkBespoke: 'Шивење по мери',
    varietiesHeading: 'Категорије',
    varietiesSub: 'Све секције из Stitch Auraa каталога. Изаберите категорију за моделе и цене.',
    viewFullCatalog: 'Цео каталог',
    selectedPiecesHeading: 'Издвојени комади',
    selectedPiecesSub: 'Преглед свештеничких и ђаконских одежди, плаштаница и барјака.',
    browseFullCatalog: 'Прегледај каталог',
    footerCollection: 'Колекција',
    footerAtelier: 'Радионица',
    footerPolicies: 'Услови',
    footerShipping: 'Достава',
    footerReturns: 'Повраћај',
    footerPrivacy: 'Приватност',
    footerTerms: 'Услови коришћења',
    footerTagline: 'Међународне поруџбине и шивење по мери',
    footerCopyright: 'Све цене у каталогу су у еврима (EUR).',
    reviewNotice: 'Аутоматски превод — литургијски и црквени термини су означени за људску проверу.',
    supportButtonLabel: 'Подршка',
    supportTitle: 'Stitch Auraa Подршка',
    supportSubtitle: 'Одговори на основу правог каталога',
    supportWelcome: 'Помаже Бог / Добар дан. Питајте ме о шифри производа, цени у еврима, мерама, посебним поруџбинама или статусу поруџбине.',
    supportPlaceholder: 'Унесите питање…',
    supportSend: 'Пошаљи',
    supportThinking: 'Проверавам каталог…',
    supportHandoffBtn: 'Пошаљите email директно',
    supportHandoffTitle: 'Пошаљите питање за Stitch Auraa',
    supportHandoffName: 'Ваше име',
    supportHandoffEmail: 'Ваш email',
    supportHandoffNote: 'Ваше питање',
    supportHandoffSubmit: 'Пошаљи email',
    supportHandoffCancel: 'Назад на чет',
    supportHandoffDone: 'Упит је забележен. Можете нам писати и на WhatsApp: +92 3336 343580.',
    supportError: 'Асистент тренутно није доступан. Пишите на stitchaura31@gmail.com или WhatsApp: +92 3336 343580.',
  },
  ar: {
    navHome: 'الرئيسية',
    navProducts: 'المنتجات',
    navCustomDesign: 'تصميم خاص',
    navSizeGuide: 'دليل المقاسات',
    navContact: 'اتصل بنا',
    navOrderTracking: 'تتبع الطلب',
    cart: 'السلة',
    languageLabel: 'اللغة',
    exploreVestments: 'استكشف الأثواب الكنسية',
    askCustomDesign: 'اطلب تصميماً خاصاً',
    perkShipping: 'شحن دولي',
    perkCurrency: 'الأسعار باليورو',
    perkBespoke: 'تفصيل حسب الطلب',
    varietiesHeading: 'الأقسام',
    varietiesSub: 'جميع أقسام كتالوج Stitch Auraa. اختر قسماً لعرض التصاميم والأسعار.',
    viewFullCatalog: 'عرض الكتالوج الكامل',
    selectedPiecesHeading: 'قطع مختارة',
    selectedPiecesSub: 'لمحة عن أثواب الكهنة والشمامسة والأكفان المقدسة والأعلام الكنسية.',
    browseFullCatalog: 'تصفح الكتالوج',
    footerCollection: 'المجموعات',
    footerAtelier: 'المشغل',
    footerPolicies: 'السياسات',
    footerShipping: 'الشحن',
    footerReturns: 'الإرجاع',
    footerPrivacy: 'سياسة الخصوصية',
    footerTerms: 'الشروط والأحكام',
    footerTagline: 'طلبات دولية وتفصيل خاص',
    footerCopyright: 'جميع أسعار الكتالوج باليورو (EUR).',
    reviewNotice: 'ترجمة آلية — المصطلحات الليتورجية والدينية تحتاج إلى مراجعة بشرية.',
    supportButtonLabel: 'الدعم',
    supportTitle: 'دعم Stitch Auraa',
    supportSubtitle: 'إجابات مبنية على الكتالوج الحقيقي والأسعار الفعلية',
    supportWelcome: 'مرحباً بك. اسألني عن أي كود منتج، السعر باليورو، المقاسات، الطلبات الخاصة، أو تتبع طلبك.',
    supportPlaceholder: 'اكتب سؤالك…',
    supportSend: 'إرسال',
    supportThinking: 'جاري البحث في الكتالوج…',
    supportHandoffBtn: 'راسل المشغل عبر البريد الإلكتروني',
    supportHandoffTitle: 'أرسل استفسارك إلى Stitch Auraa',
    supportHandoffName: 'اسمك',
    supportHandoffEmail: 'بريدك الإلكتروني',
    supportHandoffNote: 'سؤالك',
    supportHandoffSubmit: 'إرسال البريد',
    supportHandoffCancel: 'العودة للدردشة',
    supportHandoffDone: 'تم تسجيل رسالتك. يمكنك أيضاً التواصل معنا عبر واتساب: +92 3336 343580.',
    supportError: 'المساعد غير متاح حالياً. تواصل معنا عبر stitchaura31@gmail.com أو واتساب +92 3336 343580.',
  },
  ur: {
    navHome: 'ہوم',
    navProducts: 'پروڈکٹس',
    navCustomDesign: 'کسٹم ڈیزائن',
    navSizeGuide: 'سائز گائیڈ',
    navContact: 'رابطہ',
    navOrderTracking: 'آرڈر ٹریکنگ',
    cart: 'کارٹ',
    languageLabel: 'زبان',
    exploreVestments: 'لباس دیکھیں',
    askCustomDesign: 'کسٹم ڈیزائن بنوائیں',
    perkShipping: 'بین الاقوامی شپنگ',
    perkCurrency: 'قیمتیں یورو (EUR) میں',
    perkBespoke: 'اپنی پسند کی سلائی دستیاب',
    varietiesHeading: 'اقسام',
    varietiesSub: 'Stitch Auraa کیٹلاگ کے تمام حصے۔ ڈیزائن اور قیمتیں دیکھنے کے لیے کوئی بھی قسم منتخب کریں۔',
    viewFullCatalog: 'مکمل کیٹلاگ دیکھیں',
    selectedPiecesHeading: 'منتخب ڈیزائن',
    selectedPiecesSub: 'پادری، ڈیکن، مقدس چادروں اور جھنڈوں کی ایک جھلک۔',
    browseFullCatalog: 'کیٹلاگ دیکھیں',
    footerCollection: 'کلیکشن',
    footerAtelier: 'اسٹوڈیو',
    footerPolicies: 'پالیسیاں',
    footerShipping: 'شپنگ',
    footerReturns: 'واپسی',
    footerPrivacy: 'پرائیویسی پالیسی',
    footerTerms: 'شرائط و ضوابط',
    footerTagline: 'بین الاقوامی آرڈرز اور کسٹم سلائی',
    footerCopyright: 'تمام کیٹلاگ قیمتیں یورو (EUR) میں درج ہیں۔',
    reviewNotice: 'مشینی ترجمہ — مذہبی اور کلیسائی اصطلاحات انسانی جائزے کے لیے نشان زد ہیں۔',
    supportButtonLabel: 'مدد',
    supportTitle: 'Stitch Auraa سپورٹ',
    supportSubtitle: 'اصل کیٹلاگ، سائز اور آرڈر معلومات پر مبنی جوابات',
    supportWelcome: 'خوش آمدید۔ کسی بھی پروڈکٹ کوڈ، یورو میں قیمت، سائز، کسٹم ڈیزائن یا آرڈر ٹریکنگ کے بارے میں پوچھیں۔',
    supportPlaceholder: 'اپنا سوال لکھیں…',
    supportSend: 'بھیجیں',
    supportThinking: 'کیٹلاگ دیکھا جا رہا ہے…',
    supportHandoffBtn: 'اسٹوڈیو کو براہ راست ای میل کریں',
    supportHandoffTitle: 'Stitch Auraa کو سوال بھیجیں',
    supportHandoffName: 'آپ کا نام',
    supportHandoffEmail: 'آپ کا ای میل',
    supportHandoffNote: 'آپ کا سوال',
    supportHandoffSubmit: 'ای میل بھیجیں',
    supportHandoffCancel: 'چیٹ پر واپس جائیں',
    supportHandoffDone: 'آپ کا پیغام موصول ہو گیا۔ واٹس ایپ پر بھی رابطہ کر سکتے ہیں: +92 3336 343580۔',
    supportError: 'سپورٹ اسسٹنٹ عارضی طور پر دستیاب نہیں۔ stitchaura31@gmail.com یا واٹس ایپ +92 3336 343580 پر رابطہ کریں۔',
  },
};

export function getTranslation(locale: LocaleCode, key: keyof TranslationStrings): string {
  return TRANSLATIONS[locale]?.[key] ?? EN_STRINGS[key];
}

export function detectBrowserLocale(): LocaleCode {
  if (typeof navigator === 'undefined') return 'en';
  const candidates = navigator.languages?.length ? navigator.languages : [navigator.language];
  for (const raw of candidates) {
    if (!raw) continue;
    const norm = raw.toLowerCase();
    if (norm === 'en-gb') return 'en-GB';
    if (norm === 'en-au') return 'en-AU';
    const base = norm.split('-')[0];
    const match = SUPPORTED_LOCALES.find((l) => l.code.toLowerCase() === base);
    if (match) return match.code;
  }
  return 'en';
}
