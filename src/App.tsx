import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  Check,
  Copy,
  ArrowRight,
  LogOut,
  Package,
  CreditCard,
  Truck,
  Store,
  SlidersHorizontal,
  X,
  Eye,
  EyeOff,
} from 'lucide-react';

// ============================================================================
// TYPES & CONSTANTS
// ============================================================================

type UserRole = 'pelanggan' | 'reseller';

interface UserAccount {
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  phone: string;
  address: string;
  resellerCode?: string;
  createdAt: string;
}

interface Product {
  id: string;
  name: string;
  category: string;
  subcategory: string;
  price: number;
  originalPrice?: number;
  emoji: string;
  description: string;
  material: string;
  isNew?: boolean;
  isSale?: boolean;
}

interface CartItem {
  productId: string;
  quantity: number;
}

type PaymentMethod = 'transfer' | 'qris' | 'cod' | 'va';
type OrderStatus = 'menunggu_pembayaran' | 'dibayar' | 'selesai';

interface OrderItemSnapshot {
  productId: string;
  name: string;
  emoji: string;
  category: string;
  subcategory: string;
  normalPrice: number;
  unitPrice: number;
  quantity: number;
}

interface Order {
  id: string;
  userEmail: string;
  userRole: UserRole;
  recipientName: string;
  phone: string;
  address: string;
  notes: string;
  items: OrderItemSnapshot[];
  subtotal: number;
  normalSubtotal: number;
  resellerSavings: number;
  shippingCost: number;
  total: number;
  paymentMethod: PaymentMethod;
  bankChoice?: string;
  vaNumber?: string;
  status: OrderStatus;
  createdAt: string;
  paidAt?: string;
}

type PageView = 'beranda' | 'katalog' | 'keranjang' | 'checkout' | 'pesanan' | 'reseller';

const STORAGE_KEYS = {
  USERS: 'defa_shop_users_v1',
  SESSION: 'defa_shop_session_v1',
  CARTS: 'defa_shop_carts_v1',
  ORDERS: 'defa_shop_orders_v1',
};

const RESELLER_DISCOUNT_RATE = 0.15;
const STANDARD_SHIPPING = 15000;
const FREE_SHIPPING_MIN = 300000;

// ============================================================================
// CATEGORIES & 46 PRODUCTS (1 PRODUCT PER SUBCATEGORY)
// ============================================================================

interface CategoryDefinition {
  name: string;
  emoji: string;
  tagline: string;
  subcategories: string[];
}

const CATEGORIES: CategoryDefinition[] = [
  {
    name: 'Home Kitchen',
    emoji: '🍲',
    tagline: 'Perlengkapan masak, saji, dan ruang makan hangat',
    subcategories: [
      'Botol Minum',
      'Casserol',
      'Coaster',
      'Coet/Alu/Ulekan',
      'Cookware Set',
      'Cup & Saucer',
      'Dinnerware',
      'Drink Jar',
      'Drink Set',
    ],
  },
  {
    name: 'Home Appliances',
    emoji: '🎛️',
    tagline: 'Perangkat elektronik rumah praktis dan hemat daya',
    subcategories: [
      'Air Cooler',
      'Air Fryer',
      'Blender',
      'Chopper',
      'Dispenser',
      'Hair Dryer',
      'Kipas Angin',
      'Microwave',
      'Mixer',
    ],
  },
  {
    name: 'Home And Living',
    emoji: '🛋️',
    tagline: 'Furnitur santai, tekstil nyaman, dan penataan ruang',
    subcategories: [
      'Bangku Baso',
      'Bantal Dan Guling',
      'Bean Bag Dan Pouff',
      'Box/Container',
      'Cermin',
      'Decking',
      'Jemuran',
      'Kapstok',
      'Karpet',
    ],
  },
  {
    name: 'Cleaning',
    emoji: '🧹',
    tagline: 'Alat kebersihan harian agar sudut rumah selalu rapi',
    subcategories: [
      'Ember dan Baskom',
      'Kanebo',
      'Kemoceng',
      'Pel',
      'Pengki',
      'Rakboll',
      'Sapu',
      'Serbet dan Lap',
      'Sikat',
    ],
  },
  {
    name: 'Bathroom And Sanitary',
    emoji: '🛁',
    tagline: 'Kebutuhan kamar mandi bersih, kering, dan tertata',
    subcategories: [
      'Botol Sabun',
      'Gayung',
      'Handuk',
      'Rak Sabun',
      'Tempat Sabun',
      'Keset',
      'Spons Mandi',
      'Tempat Tisu',
    ],
  },
  {
    name: 'Gardening',
    emoji: '🪴',
    tagline: 'Sentuhan hijau untuk teras, balkon, dan halaman',
    subcategories: ['Standing Pot', 'Siraman Tanaman'],
  },
];

const PRODUCTS: Product[] = [
  // 1. Home Kitchen (9)
  {
    id: 'hk-01',
    name: 'Tumbler Vakum Tutup Kayu Akasia 750ml',
    category: 'Home Kitchen',
    subcategory: 'Botol Minum',
    price: 135000,
    emoji: '🥤',
    description: 'Botol minum dinding ganda tahan panas hingga 12 jam dan dingin 24 jam dengan tutup ulir kayu akasia alami.',
    material: 'Stainless Steel 304 & Kayu Akasia',
    isNew: true,
  },
  {
    id: 'hk-02',
    name: 'Panci Casserole Keramik Terracotta 24cm',
    category: 'Home Kitchen',
    subcategory: 'Casserol',
    price: 340000,
    originalPrice: 395000,
    emoji: '🍲',
    description: 'Panci saji dan masak berbahan keramik tebal yang meratakan panas dengan lembut untuk sup maupun semur keluarga.',
    material: 'Keramik Stoneware Tahan Oven',
    isSale: true,
  },
  {
    id: 'hk-03',
    name: 'Set Tatakan Gelas Anyaman Rotan Isi 6',
    category: 'Home Kitchen',
    subcategory: 'Coaster',
    price: 65000,
    emoji: '🍪',
    description: 'Enam tatakan gelas rajut tangan dengan wadah penyimpanan senada untuk melindungi meja kayu dari embun gelas.',
    material: 'Rotan Alami Kalimantan',
  },
  {
    id: 'hk-04',
    name: 'Cobek & Ulekan Batu Andesit Asli 22cm',
    category: 'Home Kitchen',
    subcategory: 'Coet/Alu/Ulekan',
    price: 95000,
    emoji: '🪨',
    description: 'Cobek batu gunung padat tanpa campuran semen, permukaan berpori pas untuk menghaluskan sambal dengan cepat.',
    material: 'Batu Andesit Pahat Utuh',
  },
  {
    id: 'hk-05',
    name: 'Cookware Set Granit Krem Anti Lengket 5 Pcs',
    category: 'Home Kitchen',
    subcategory: 'Cookware Set',
    price: 1250000,
    originalPrice: 1450000,
    emoji: '🍳',
    description: 'Paket lengkap frypan 24cm, wokpan 28cm, saucepan 18cm, dan tutup kaca gagang motif kayu lembut.',
    material: 'Die-Cast Aluminium Lapis Granit Bebas PFOA',
    isSale: true,
  },
  {
    id: 'hk-06',
    name: 'Set Cangkir & Lepek Keramik Matte 4 Pasang',
    category: 'Home Kitchen',
    subcategory: 'Cup & Saucer',
    price: 220000,
    emoji: '☕',
    description: 'Empat pasang cangkir teh dan kopi 220ml bertekstur pasir hangat yang nyaman digenggam di pagi hari.',
    material: 'Keramik Glasir Matte',
    isNew: true,
  },
  {
    id: 'hk-07',
    name: 'Paket Piring & Mangkuk Makan Keluarga 12 Pcs',
    category: 'Home Kitchen',
    subcategory: 'Dinnerware',
    price: 580000,
    originalPrice: 660000,
    emoji: '🍽️',
    description: 'Terdiri dari 4 piring makan, 4 piring saji kecil, dan 4 mangkuk sup warna krem tepi cokelat tanah.',
    material: 'Stoneware Aman Microwave',
    isSale: true,
  },
  {
    id: 'hk-08',
    name: 'Dispenser Minuman Kaca Kran Stainless 5 Liter',
    category: 'Home Kitchen',
    subcategory: 'Drink Jar',
    price: 245000,
    emoji: '🫙',
    description: 'Wadah infused water dan es buah berkapasitas besar lengkap dengan dudukan kayu solid yang stabil.',
    material: 'Kaca Tebal, Kran Stainless & Dudukan Pinus',
  },
  {
    id: 'hk-09',
    name: 'Teko Kaca Borosilikat & 4 Gelas Teh Hangat',
    category: 'Home Kitchen',
    subcategory: 'Drink Set',
    price: 210000,
    emoji: '🫖',
    description: 'Teko saringan daun teh tahan api kompor kecil 1.2L disertai empat gelas kaca bening ringan.',
    material: 'Kaca Borosilikat Tahan Panas',
    isNew: true,
  },

  // 2. Home Appliances (9)
  {
    id: 'ha-01',
    name: 'Penyejuk Ruangan Air Cooler Ionizer 7 Liter',
    category: 'Home Appliances',
    subcategory: 'Air Cooler',
    price: 1150000,
    originalPrice: 1320000,
    emoji: '❄️',
    description: 'Hembusan udara sejuk alami dengan tangki air 7 liter, 2 kotak ice pack, dan konsumsi daya hanya 65 Watt.',
    material: 'ABS Polimer & Filter Honeycomb',
    isSale: true,
  },
  {
    id: 'ha-02',
    name: 'Air Fryer Rendah Watt Jendela Kaca 4.5L',
    category: 'Home Appliances',
    subcategory: 'Air Fryer',
    price: 790000,
    originalPrice: 920000,
    emoji: '🍟',
    description: 'Menggoreng renyah tanpa minyak dengan jendela pantau transparan, pengaturan suhu presisi, dan daya 650 Watt.',
    material: 'Bodi Tahan Panas & Keranjang Anti Lengket',
    isSale: true,
  },
  {
    id: 'ha-03',
    name: 'Blender Jar Kaca 1.5L Pisau Baja 6 Mata',
    category: 'Home Appliances',
    subcategory: 'Blender',
    price: 465000,
    emoji: '🍹',
    description: 'Menghancurkan es batu dan buah beku hingga halus lembut lengkap dengan dry mill penggiling biji kopi.',
    material: 'Jar Kaca Tebal & Mata Pisau Titanium',
  },
  {
    id: 'ha-04',
    name: 'Food Chopper Penggiling Daging & Bumbu 2L',
    category: 'Home Appliances',
    subcategory: 'Chopper',
    price: 315000,
    emoji: '🧄',
    description: 'Mangkuk stainless 2 liter anti pecah dengan 2 tingkat kecepatan untuk mencincang daging maupun bumbu dapur.',
    material: 'Stainless Steel Food Grade',
    isNew: true,
  },
  {
    id: 'ha-05',
    name: 'Dispenser Air Galon Bawah 3 Suhu Hemat Listrik',
    category: 'Home Appliances',
    subcategory: 'Dispenser',
    price: 1380000,
    emoji: '🚰',
    description: 'Tanpa perlu angkat galon berat, menyediakan air panas pengaman anak, normal, dan dingin sepanjang hari.',
    material: 'Tangki Stainless 304 & Panel Krem',
  },
  {
    id: 'ha-06',
    name: 'Pengering Rambut Ionik Lipat Senyap 800W',
    category: 'Home Appliances',
    subcategory: 'Hair Dryer',
    price: 265000,
    emoji: '💨',
    description: 'Hair dryer ringan dengan teknologi ion negatif menjaga kelembapan rambut dan gagang lipat praktis dibawa.',
    material: 'Polikarbonat Matte Tahan Panas',
    isNew: true,
  },
  {
    id: 'ha-07',
    name: 'Kipas Angin Berdiri 16 Inci Baling Senyap',
    category: 'Home Appliances',
    subcategory: 'Kipas Angin',
    price: 375000,
    emoji: '🌀',
    description: 'Lima bilah baling aerodinamis dengan tiga pilihan kecepatan angin merata dan tinggi tiang yang dapat diatur.',
    material: 'Motor Tembaga Murni & Grill Besi',
  },
  {
    id: 'ha-08',
    name: 'Microwave Oven Digital Pemanas Merata 20L',
    category: 'Home Appliances',
    subcategory: 'Microwave',
    price: 1290000,
    originalPrice: 1490000,
    emoji: '🎛️',
    description: 'Microwave gaya retro hangat kapasitas 20 liter dengan fitur defrost cepat dan putaran piringan kaca 360 derajat.',
    material: 'Baja Lapis Enamel Mudah Dibersihkan',
    isSale: true,
  },
  {
    id: 'ha-09',
    name: 'Stand Mixer Adonan Kue Mangkuk Putar 4L',
    category: 'Home Appliances',
    subcategory: 'Mixer',
    price: 680000,
    emoji: '🥣',
    description: 'Dilengkapi pengocok telur dan pengaduk adonan roti berbahan baja nirkarat dengan 5 level kecepatan stabil.',
    material: 'Bodi ABS Krem & Mangkuk Stainless 4L',
  },

  // 3. Home And Living (9)
  {
    id: 'hl-01',
    name: 'Bangku Baso Kayu Jati Solid Tumpuk Rapi',
    category: 'Home And Living',
    subcategory: 'Bangku Baso',
    price: 145000,
    emoji: '🪑',
    description: 'Bangku duduk ekstra tinggi 46cm yang dapat ditumpuk hemat tempat saat tidak dipakai menerima tamu.',
    material: 'Kayu Jati Perhutani Finishing Natural',
  },
  {
    id: 'hl-02',
    name: 'Paket Bantal & Guling Microfiber Katun Lembut',
    category: 'Home And Living',
    subcategory: 'Bantal Dan Guling',
    price: 230000,
    originalPrice: 275000,
    emoji: '🛏️',
    description: 'Satu bantal kepala dan satu guling padat empuk anti alergi dengan kain pembungkus katun dingin di kulit.',
    material: 'Serat Microfiber Goose-Feel & Katun 100%',
    isSale: true,
  },
  {
    id: 'hl-03',
    name: 'Bean Bag Kanvas Krem Plus Pouff Sandaran Kaki',
    category: 'Home And Living',
    subcategory: 'Bean Bag Dan Pouff',
    price: 540000,
    emoji: '🛋️',
    description: 'Kursi santai baca buku lengkap dengan isian butiran EPS empuk dan pouff bundar senada yang sarungnya bisa dicuci.',
    material: 'Kanvas Katun Tebal & Butiran EPS Virgin',
    isNew: true,
  },
  {
    id: 'hl-04',
    name: 'Kotak Penyimpanan Lipat Linen Tutup Rapat 45L',
    category: 'Home And Living',
    subcategory: 'Box/Container',
    price: 125000,
    emoji: '📦',
    description: 'Kontainer pakaian, mainan, atau selimut dengan rangka kokoh yang bisa dilipat rata saat sedang kosong.',
    material: 'Kain Linen Oxford & Papan MDF Kaku',
  },
  {
    id: 'hl-05',
    name: 'Cermin Dinding Bundar Bingkai Kayu Sungkai 60cm',
    category: 'Home And Living',
    subcategory: 'Cermin',
    price: 420000,
    emoji: '🪞',
    description: 'Cermin pantulan jernih tanpa distorsi dengan bingkai kayu sungkai hangat untuk ruang tamu maupun meja rias.',
    material: 'Kaca Perak 4mm & Bingkai Kayu Sungkai',
    isNew: true,
  },
  {
    id: 'hl-06',
    name: 'Ubin Kayu Decking Balkon Sistem Klik Isi 6 Pcs',
    category: 'Home And Living',
    subcategory: 'Decking',
    price: 285000,
    emoji: '🟫',
    description: 'Ubin kayu 30x30cm tahan cuaca dengan alas drainase plastik interlocking yang dipasang mudah tanpa lem.',
    material: 'Kayu Bengkirai Oven & Alas PVC Klik',
  },
  {
    id: 'hl-07',
    name: 'Jemuran Pakaian Lipat Sayap Aluminium Kokoh',
    category: 'Home And Living',
    subcategory: 'Jemuran',
    price: 360000,
    emoji: '👕',
    description: 'Jemuran anti karat ringan dipindahkan ke dalam maupun luar rumah dengan gantungan hanger di kedua sisi.',
    material: 'Aluminium Anodized Anti Karat',
  },
  {
    id: 'hl-08',
    name: 'Kapstok Gantungan Baju Dinding Kayu 6 Kait',
    category: 'Home And Living',
    subcategory: 'Kapstok',
    price: 85000,
    emoji: '🧥',
    description: 'Gantungan jaket, tas, dan topi rapi di balik pintu atau dinding masuk lengkap dengan sekrup tersembunyi.',
    material: 'Kayu Pinus Solid & Kait Kuningan',
  },
  {
    id: 'hl-09',
    name: 'Karpet Ruang Tamu Tenun Rajut Motif Bumi 160x230',
    category: 'Home And Living',
    subcategory: 'Karpet',
    price: 650000,
    originalPrice: 780000,
    emoji: '🧶',
    description: 'Karpet tenun datar lembut di telapak kaki dengan alas bintik anti selip dan warna hangat mudah dipadukan.',
    material: 'Katun Chenille Tenun & Alas Anti-Slip',
    isSale: true,
  },

  // 4. Cleaning (9)
  {
    id: 'cl-01',
    name: 'Paket Ember Gagang Baja & Baskom Cuci 18L',
    category: 'Cleaning',
    subcategory: 'Ember dan Baskom',
    price: 78000,
    emoji: '🪣',
    description: 'Sepasang ember 18 liter berbibir tuang rapi dan baskom serbaguna warna hijau sage tebal anti pecah.',
    material: 'Plastik PP Murni Tebal',
  },
  {
    id: 'cl-02',
    name: 'Lap Kanebo Serat PVA Daya Serap Ekstra',
    category: 'Cleaning',
    subcategory: 'Kanebo',
    price: 32000,
    emoji: '🧽',
    description: 'Menyerap tumpahan air di meja kaca, dapur, dan kendaraan dalam sekali usap tanpa meninggalkan serat benang.',
    material: 'PVA Sintetis Serat Penguat',
  },
  {
    id: 'cl-03',
    name: 'Kemoceng Microfiber Gagang Teleskopik 2 Meter',
    category: 'Cleaning',
    subcategory: 'Kemoceng',
    price: 48000,
    emoji: '🪶',
    description: 'Kepala kemoceng dapat ditekuk untuk membersihkan bagian atas lemari, AC, dan bingkai foto tanpa debu beterbangan.',
    material: 'Serat Microfiber Statis & Tiang Stainless',
  },
  {
    id: 'cl-04',
    name: 'Alat Pel Lantai Putar Otomatis Bucket Stainless',
    category: 'Cleaning',
    subcategory: 'Pel',
    price: 235000,
    originalPrice: 280000,
    emoji: '🧹',
    description: 'Peras kain pel kering maksimal tanpa mengotori tangan lengkap dengan 2 kain refill microfiber tebal.',
    material: 'Saringan Putar Stainless & Gagang Kokoh',
    isSale: true,
  },
  {
    id: 'cl-05',
    name: 'Pengki Sampah Berdiri Bibir Karet Rapat',
    category: 'Cleaning',
    subcategory: 'Pengki',
    price: 45000,
    emoji: '🗑️',
    description: 'Pengki bergagang tinggi dengan gerigi pembersih bulu sapu dan bibir karet tipis agar debu halus tidak tersisa.',
    material: 'PP Matte & Karet TPR Elastis',
  },
  {
    id: 'cl-06',
    name: 'Sikat Plafon Rakboll Pembersih Sarang Laba-Laba',
    category: 'Cleaning',
    subcategory: 'Rakboll',
    price: 55000,
    emoji: '🕸️',
    description: 'Bulu bundar melengkung menjangkau sudut plafon tinggi hingga 2.6 meter dan mudah dibilas air bersih.',
    material: 'Nilon Lentur & Tongkat Teleskopik',
    isNew: true,
  },
  {
    id: 'cl-07',
    name: 'Sapu Lantai Ijuk Halus Gagang Kayu Nyaman',
    category: 'Cleaning',
    subcategory: 'Sapu',
    price: 42000,
    emoji: '🌾',
    description: 'Sapu ijuk pilihan yang sudah disisir rapi sehingga tidak mudah rontok saat pertama kali menyapu rumah.',
    material: 'Ijuk Aren Pilihan & Gagang Kayu Halus',
  },
  {
    id: 'cl-08',
    name: 'Set Serbet Dapur Katun Waffle Isi 4 Lembar',
    category: 'Cleaning',
    subcategory: 'Serbet dan Lap',
    price: 58000,
    emoji: '🧻',
    description: 'Empat kain lap piring dan meja dapur bertekstur waffle yang cepat kering dan tidak berbau lembap.',
    material: '100% Katun Tenun Waffle',
  },
  {
    id: 'cl-09',
    name: 'Sikat Lantai & Sudut Nat Kamar Mandi 2-in-1',
    category: 'Cleaning',
    subcategory: 'Sikat',
    price: 36000,
    emoji: '🪥',
    description: 'Kepala sikat berbentuk V untuk menyikat celah nat keramik dilengkapi karet pendorong air di sisi belakang.',
    material: 'Bulu PP Kaku & Gagang Besi Lapis',
  },

  // 5. Bathroom And Sanitary (8)
  {
    id: 'bs-01',
    name: 'Botol Dispenser Sabun Cair Keramik Matte 400ml',
    category: 'Bathroom And Sanitary',
    subcategory: 'Botol Sabun',
    price: 88000,
    emoji: '🧴',
    description: 'Botol isi ulang sabun cuci tangan dan sampo dengan pompa halus anti macet untuk tampilan wastafel rapi.',
    material: 'Keramik Matte & Pompa ABS Lapis Bambu',
    isNew: true,
  },
  {
    id: 'bs-02',
    name: 'Gayung Mandi Minimalis Gagang Kayu Tahan Air',
    category: 'Bathroom And Sanitary',
    subcategory: 'Gayung',
    price: 28000,
    emoji: '🥄',
    description: 'Gayung berkapasitas 1.3 liter dengan lekuk nyaman digenggam dan lubang gantung di ujung gagang.',
    material: 'PP Tebal Krem & Gagang Kayu Lapis Vernis',
  },
  {
    id: 'bs-03',
    name: 'Handuk Mandi Dewasa Katun Bambu 70x140cm',
    category: 'Bathroom And Sanitary',
    subcategory: 'Handuk',
    price: 135000,
    originalPrice: 160000,
    emoji: '🛁',
    description: 'Handuk tebal gramasi 500 gsm yang lembut alami, antibakteri, dan cepat menyerap air sehabis mandi.',
    material: 'Serat Katun Bambu Organik',
    isSale: true,
  },
  {
    id: 'bs-04',
    name: 'Rak Sabun Dinding Kamar Mandi Aluminium 2 Susun',
    category: 'Bathroom And Sanitary',
    subcategory: 'Rak Sabun',
    price: 115000,
    emoji: '🗄️',
    description: 'Rak penyimpanan botol sampo dan sabun dengan dasar berlubang anti genangan air, pasang dengan lem kuat atau sekrup.',
    material: 'Aluminium Space Matte Anti Karat',
  },
  {
    id: 'bs-05',
    name: 'Tempat Sabun Batang Kayu Jati Drainase Kering',
    category: 'Bathroom And Sanitary',
    subcategory: 'Tempat Sabun',
    price: 38000,
    emoji: '🧼',
    description: 'Tatakan sabun batang berkisi miring agar air langsung mengalir turun dan sabun tidak mudah lembek.',
    material: 'Kayu Jati Alami Tahan Lembap',
  },
  {
    id: 'bs-06',
    name: 'Keset Kamar Mandi Diatomite Serap Instan 40x60',
    category: 'Bathroom And Sanitary',
    subcategory: 'Keset',
    price: 110000,
    emoji: '🦶',
    description: 'Keset diatomite lembut lentur yang menyerap pijakan kaki basah dalam hitungan detik dengan alas karet pakem.',
    material: 'Diatomite Soft Mat & Karet Alam',
    isNew: true,
  },
  {
    id: 'bs-07',
    name: 'Spons Mandi Jaring & Loofah Alami Lembut',
    category: 'Bathroom And Sanitary',
    subcategory: 'Spons Mandi',
    price: 22000,
    emoji: '🫧',
    description: 'Menghasilkan busa sabun melimpah dengan pijatan lembut mengangkat sel kulit mati dilengkapi tali gantung katun.',
    material: 'Serat Ramie & Jaring PE Halus',
  },
  {
    id: 'bs-08',
    name: 'Kotak Tempat Tisu Kamar Mandi Tutup Kayu',
    category: 'Bathroom And Sanitary',
    subcategory: 'Tempat Tisu',
    price: 75000,
    emoji: '🤧',
    description: 'Melindungi tisu wajah maupun gulung dari cipratan air wastafel dengan tutup kayu rata yang cantik.',
    material: 'ABS Putih Krem & Tutup Kayu Ek',
  },

  // 6. Gardening (2)
  {
    id: 'gd-01',
    name: 'Standing Pot Tanaman Besi & Kayu 2 Tingkat',
    category: 'Gardening',
    subcategory: 'Standing Pot',
    price: 195000,
    emoji: '🪴',
    description: 'Rak dudukan pot tanaman indoor maupun teras teduh dengan tatakan kayu bundar diameter 24cm yang kokoh.',
    material: 'Besi Powder Coating & Kayu Mahoni',
    isNew: true,
  },
  {
    id: 'gd-02',
    name: 'Teko Siraman Tanaman Moncong Panjang 2.5L',
    category: 'Gardening',
    subcategory: 'Siraman Tanaman',
    price: 82000,
    originalPrice: 98000,
    emoji: '🚿',
    description: 'Alat siram tanaman dengan moncong ramping terukur agar air langsung menyentuh media tanah tanpa membasahi lantai.',
    material: 'PP Tebal Hijau Sage & Moncong Stainless',
    isSale: true,
  },
];

// ============================================================================
// FORMATTING & PRICING HELPERS
// ============================================================================

function formatRupiah(amount: number): string {
  const rounded = Math.round(amount);
  const formatted = Math.abs(rounded)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${rounded < 0 ? '-' : ''}Rp${formatted}`;
}

function getEffectivePrice(normalPrice: number, role: UserRole): number {
  if (role === 'reseller') {
    return Math.round(normalPrice * (1 - RESELLER_DISCOUNT_RATE));
  }
  return normalPrice;
}

function calculateShipping(subtotal: number): number {
  if (subtotal <= 0) return 0;
  return subtotal >= FREE_SHIPPING_MIN ? 0 : STANDARD_SHIPPING;
}

function normalizePhoneDigits(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (!digits) return '081200000000';
  if (digits.startsWith('62')) {
    return '0' + digits.slice(2);
  }
  return digits;
}

function createVirtualAccountFromPhone(phone: string, bankChoice = 'BCA'): string {
  const prefixes: Record<string, string> = {
    BCA: '8808',
    Mandiri: '8902',
    BNI: '8810',
  };
  const prefix = prefixes[bankChoice] || '8808';
  const digits = normalizePhoneDigits(phone);
  return `${prefix}${digits}`;
}

function formatVaSpaced(va: string): string {
  return va.replace(/(.{4})/g, '$1 ').trim();
}

function formatDateId(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

// ============================================================================
// DEFAULT SEED DATA FOR LOCALSTORAGE
// ============================================================================

const DEMO_USERS: UserAccount[] = [
  {
    id: 'usr-demo-pelanggan',
    name: 'Nadia Putri',
    email: 'pelanggan@defa.shop',
    password: 'demo123',
    role: 'pelanggan',
    phone: '081234567890',
    address: 'Jl. Kemang Timur No. 24, Bangka, Mampang Prapatan, Jakarta Selatan 12730',
    createdAt: '2026-11-10T09:00:00.000Z',
  },
  {
    id: 'usr-demo-reseller',
    name: 'Budi Santoso',
    email: 'reseller@defa.shop',
    password: 'demo123',
    role: 'reseller',
    phone: '081398765432',
    address: 'Jl. Buah Batu No. 108, Lengkong, Kota Bandung 40265',
    resellerCode: 'DEFA-RES-8821',
    createdAt: '2026-10-15T08:30:00.000Z',
  },
];

function createSeedOrders(): Order[] {
  return [
    {
      id: 'DF-261204',
      userEmail: 'pelanggan@defa.shop',
      userRole: 'pelanggan',
      recipientName: 'Nadia Putri',
      phone: '081234567890',
      address: 'Jl. Kemang Timur No. 24, Bangka, Mampang Prapatan, Jakarta Selatan 12730',
      notes: 'Tolong bungkus bubble wrap tebal untuk panci keramik.',
      items: [
        {
          productId: 'hk-02',
          name: 'Panci Casserole Keramik Terracotta 24cm',
          emoji: '🍲',
          category: 'Home Kitchen',
          subcategory: 'Casserol',
          normalPrice: 340000,
          unitPrice: 340000,
          quantity: 1,
        },
        {
          productId: 'hk-03',
          name: 'Set Tatakan Gelas Anyaman Rotan Isi 6',
          emoji: '🍪',
          category: 'Home Kitchen',
          subcategory: 'Coaster',
          normalPrice: 65000,
          unitPrice: 65000,
          quantity: 1,
        },
      ],
      subtotal: 405000,
      normalSubtotal: 405000,
      resellerSavings: 0,
      shippingCost: 0,
      total: 405000,
      paymentMethod: 'va',
      bankChoice: 'BCA',
      vaNumber: '8808081234567890',
      status: 'menunggu_pembayaran',
      createdAt: '2026-12-16T14:20:00.000Z',
    },
    {
      id: 'DF-261189',
      userEmail: 'reseller@defa.shop',
      userRole: 'reseller',
      recipientName: 'Toko Rumah Budi (Budi Santoso)',
      phone: '081398765432',
      address: 'Jl. Buah Batu No. 108, Lengkong, Kota Bandung 40265',
      notes: 'Stok etalase toko minggu ke-2.',
      items: [
        {
          productId: 'hk-05',
          name: 'Cookware Set Granit Krem Anti Lengket 5 Pcs',
          emoji: '🍳',
          category: 'Home Kitchen',
          subcategory: 'Cookware Set',
          normalPrice: 1250000,
          unitPrice: Math.round(1250000 * 0.85),
          quantity: 2,
        },
        {
          productId: 'ha-04',
          name: 'Food Chopper Penggiling Daging & Bumbu 2L',
          emoji: '🧄',
          category: 'Home Appliances',
          subcategory: 'Chopper',
          normalPrice: 315000,
          unitPrice: Math.round(315000 * 0.85),
          quantity: 3,
        },
      ],
      subtotal: Math.round(1250000 * 0.85) * 2 + Math.round(315000 * 0.85) * 3,
      normalSubtotal: 1250000 * 2 + 315000 * 3,
      resellerSavings:
        1250000 * 2 +
        315000 * 3 -
        (Math.round(1250000 * 0.85) * 2 + Math.round(315000 * 0.85) * 3),
      shippingCost: 0,
      total: Math.round(1250000 * 0.85) * 2 + Math.round(315000 * 0.85) * 3,
      paymentMethod: 'transfer',
      bankChoice: 'BCA',
      status: 'dibayar',
      createdAt: '2026-12-12T10:15:00.000Z',
      paidAt: '2026-12-12T10:42:00.000Z',
    },
    {
      id: 'DF-261215',
      userEmail: 'reseller@defa.shop',
      userRole: 'reseller',
      recipientName: 'Toko Rumah Budi (Budi Santoso)',
      phone: '081398765432',
      address: 'Jl. Buah Batu No. 108, Lengkong, Kota Bandung 40265',
      notes: 'Restock perlengkapan kamar mandi & taman.',
      items: [
        {
          productId: 'bs-03',
          name: 'Handuk Mandi Dewasa Katun Bambu 70x140cm',
          emoji: '🛁',
          category: 'Bathroom And Sanitary',
          subcategory: 'Handuk',
          normalPrice: 135000,
          unitPrice: Math.round(135000 * 0.85),
          quantity: 4,
        },
        {
          productId: 'gd-01',
          name: 'Standing Pot Tanaman Besi & Kayu 2 Tingkat',
          emoji: '🪴',
          category: 'Gardening',
          subcategory: 'Standing Pot',
          normalPrice: 195000,
          unitPrice: Math.round(195000 * 0.85),
          quantity: 2,
        },
      ],
      subtotal: Math.round(135000 * 0.85) * 4 + Math.round(195000 * 0.85) * 2,
      normalSubtotal: 135000 * 4 + 195000 * 2,
      resellerSavings:
        135000 * 4 +
        195000 * 2 -
        (Math.round(135000 * 0.85) * 4 + Math.round(195000 * 0.85) * 2),
      shippingCost: 0,
      total: Math.round(135000 * 0.85) * 4 + Math.round(195000 * 0.85) * 2,
      paymentMethod: 'qris',
      status: 'menunggu_pembayaran',
      createdAt: '2026-12-16T18:05:00.000Z',
    },
  ];
}

// ============================================================================
// QRIS SAMPLE SVG COMPONENT
// ============================================================================

function QrisSampleCode({ seedText, amount }: { seedText: string; amount: number }) {
  const size = 21;
  const cells = useMemo(() => {
    let hash = 2166136261;
    const str = `${seedText}-${amount}-DEFASHOP`;
    for (let i = 0; i < str.length; i++) {
      hash ^= str.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }

    const isFinder = (r: number, c: number, topR: number, leftC: number) => {
      const dr = r - topR;
      const dc = c - leftC;
      if (dr < 0 || dr > 6 || dc < 0 || dc > 6) return null;
      if (dr === 0 || dr === 6 || dc === 0 || dc === 6) return true;
      if (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4) return true;
      return false;
    };

    const grid: boolean[][] = [];
    let state = hash >>> 0;
    for (let r = 0; r < size; r++) {
      const row: boolean[] = [];
      for (let c = 0; c < size; c++) {
        const f1 = isFinder(r, c, 0, 0);
        const f2 = isFinder(r, c, 0, size - 7);
        const f3 = isFinder(r, c, size - 7, 0);
        if (f1 !== null) {
          row.push(f1);
        } else if (f2 !== null) {
          row.push(f2);
        } else if (f3 !== null) {
          row.push(f3);
        } else if ((r < 8 && c < 8) || (r < 8 && c >= size - 8) || (r >= size - 8 && c < 8)) {
          row.push(false);
        } else if (r === 6 || c === 6) {
          row.push((r + c) % 2 === 0);
        } else {
          state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
          row.push((state & 3) !== 0 && (state & 1) === 1);
        }
      }
      grid.push(row);
    }
    return grid;
  }, [seedText, amount]);

  return (
    <div className="inline-flex flex-col items-center rounded-xl border border-[#E4D6C0] bg-white p-4 text-center">
      <div className="mb-2 w-full border-b border-[#EFE5D5] pb-2">
        <p className="text-xs font-bold tracking-wider text-[#2C2119]">QRIS · CONTOH PEMBAYARAN</p>
        <p className="text-xs text-[#6E5C4F]">DEFA SHOP RUMAH TANGGA</p>
      </div>
      <svg
        viewBox={`0 0 ${size + 2} ${size + 2}`}
        className="h-44 w-44"
        role="img"
        aria-label="Kode QRIS contoh untuk pembayaran Defa Shop"
      >
        <rect width={size + 2} height={size + 2} fill="#FFFFFF" />
        {cells.map((row, r) =>
          row.map((filled, c) =>
            filled ? (
              <rect
                key={`${r}-${c}`}
                x={c + 1}
                y={r + 1}
                width={0.96}
                height={0.96}
                rx={0.12}
                fill="#2C2119"
              />
            ) : null
          )
        )}
      </svg>
      <div className="mt-2 w-full border-t border-[#EFE5D5] pt-2 text-xs text-[#6E5C4F]">
        <p className="tabular-nums">NMID: ID1026048829104</p>
        <p className="mt-0.5 font-semibold text-[#2C2119] tabular-nums">
          Nominal: {formatRupiah(amount)}
        </p>
      </div>
    </div>
  );
}

// ============================================================================
// MAIN APPLICATION
// ============================================================================

export default function App() {
  // ---- Persistent Users ----
  const [users, setUsers] = useState<UserAccount[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.USERS);
      if (saved) {
        const parsed: UserAccount[] = JSON.parse(saved);
        // Ensure demo accounts always exist
        const emails = new Set(parsed.map((u) => u.email.toLowerCase()));
        const merged = [...parsed];
        for (const demo of DEMO_USERS) {
          if (!emails.has(demo.email.toLowerCase())) {
            merged.push(demo);
          }
        }
        return merged;
      }
    } catch {
      // Fallback to demo users
    }
    return DEMO_USERS;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
    } catch {
      // Ignore storage quota errors
    }
  }, [users]);

  // ---- Persistent Active Session ----
  const [currentUserEmail, setCurrentUserEmail] = useState<string | null>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.SESSION);
    } catch {
      return null;
    }
  });

  const currentUser = useMemo(() => {
    if (!currentUserEmail) return null;
    return users.find((u) => u.email.toLowerCase() === currentUserEmail.toLowerCase()) || null;
  }, [users, currentUserEmail]);

  useEffect(() => {
    try {
      if (currentUserEmail) {
        localStorage.setItem(STORAGE_KEYS.SESSION, currentUserEmail);
      } else {
        localStorage.removeItem(STORAGE_KEYS.SESSION);
      }
    } catch {
      // Ignore
    }
  }, [currentUserEmail]);

  // ---- Persistent Carts (per user email) ----
  const [cartsByEmail, setCartsByEmail] = useState<Record<string, CartItem[]>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CARTS);
      if (saved) return JSON.parse(saved);
    } catch {
      // Ignore
    }
    return {};
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.CARTS, JSON.stringify(cartsByEmail));
    } catch {
      // Ignore
    }
  }, [cartsByEmail]);

  // ---- Persistent Orders ----
  const [orders, setOrders] = useState<Order[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.ORDERS);
      if (saved) return JSON.parse(saved);
    } catch {
      // Ignore
    }
    return createSeedOrders();
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
    } catch {
      // Ignore
    }
  }, [orders]);

  // ---- Navigation & Filters State ----
  const [page, setPage] = useState<PageView>('beranda');
  const [homeTab, setHomeTab] = useState<'sale' | 'new'>('sale');
  const [catalogSearch, setCatalogSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>('Semua');
  const [catalogSort, setCatalogSort] = useState<'pilihan' | 'termurah' | 'termahal' | 'promo'>('pilihan');
  const [selectedProductModal, setSelectedProductModal] = useState<Product | null>(null);

  // ---- Reseller Price Table Filter State ----
  const [resellerSearch, setResellerSearch] = useState('');
  const [resellerCatFilter, setResellerCatFilter] = useState<string>('Semua');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // ---- Toast Feedback ----
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  // ---- Auth Form State ----
  const [authMode, setAuthMode] = useState<'masuk' | 'daftar'>('masuk');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [regName, setRegName] = useState('');
  const [regRole, setRegRole] = useState<UserRole>('pelanggan');
  const [regPhone, setRegPhone] = useState('');
  const [regAddress, setRegAddress] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  // ---- Checkout Form State ----
  const [coName, setCoName] = useState('');
  const [coPhone, setCoPhone] = useState('');
  const [coAddress, setCoAddress] = useState('');
  const [coNotes, setCoNotes] = useState('');
  const [coPayment, setCoPayment] = useState<PaymentMethod>('transfer');
  const [coBank, setCoBank] = useState<'BCA' | 'Mandiri' | 'BNI'>('BCA');
  const [coError, setCoError] = useState<string | null>(null);
  const [highlightedOrderId, setHighlightedOrderId] = useState<string | null>(null);

  // Sync checkout form defaults when user logs in or opens checkout
  useEffect(() => {
    if (currentUser) {
      setCoName(currentUser.name);
      setCoPhone(currentUser.phone || '081234567890');
      setCoAddress(currentUser.address || '');
    }
  }, [currentUser]);

  // ---- Active User Cart Helpers ----
  const activeCart: CartItem[] = useMemo(() => {
    if (!currentUser) return [];
    return cartsByEmail[currentUser.email.toLowerCase()] || [];
  }, [cartsByEmail, currentUser]);

  const cartDetails = useMemo(() => {
    const role: UserRole = currentUser?.role || 'pelanggan';
    const detailed = activeCart
      .map((ci) => {
        const product = PRODUCTS.find((p) => p.id === ci.productId);
        if (!product) return null;
        const unitPrice = getEffectivePrice(product.price, role);
        return {
          product,
          quantity: ci.quantity,
          normalPrice: product.price,
          unitPrice,
          lineTotal: unitPrice * ci.quantity,
          normalLineTotal: product.price * ci.quantity,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    const totalItems = detailed.reduce((acc, item) => acc + item.quantity, 0);
    const subtotal = detailed.reduce((acc, item) => acc + item.lineTotal, 0);
    const normalSubtotal = detailed.reduce((acc, item) => acc + item.normalLineTotal, 0);
    const resellerSavings = normalSubtotal - subtotal;
    const shippingCost = calculateShipping(subtotal);
    const grandTotal = subtotal + shippingCost;
    const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_MIN - subtotal);

    return {
      items: detailed,
      totalItems,
      subtotal,
      normalSubtotal,
      resellerSavings,
      shippingCost,
      grandTotal,
      remainingForFreeShipping,
    };
  }, [activeCart, currentUser]);

  const updateCartQuantity = (productId: string, deltaOrExact: number, isExact = false) => {
    if (!currentUser) return;
    const emailKey = currentUser.email.toLowerCase();
    setCartsByEmail((prev) => {
      const currentList = prev[emailKey] || [];
      const existing = currentList.find((item) => item.productId === productId);
      let nextList: CartItem[];
      if (existing) {
        const nextQty = isExact ? deltaOrExact : existing.quantity + deltaOrExact;
        if (nextQty <= 0) {
          nextList = currentList.filter((item) => item.productId !== productId);
        } else {
          nextList = currentList.map((item) =>
            item.productId === productId ? { ...item, quantity: nextQty } : item
          );
        }
      } else {
        const nextQty = isExact ? deltaOrExact : deltaOrExact;
        if (nextQty <= 0) return prev;
        nextList = [...currentList, { productId, quantity: nextQty }];
      }
      return { ...prev, [emailKey]: nextList };
    });
  };

  const handleAddToCart = (product: Product, qty = 1) => {
    updateCartQuantity(product.id, qty, false);
    showToast(`${product.name} ditambahkan ke keranjang`);
  };

  const clearActiveCart = () => {
    if (!currentUser) return;
    const emailKey = currentUser.email.toLowerCase();
    setCartsByEmail((prev) => ({ ...prev, [emailKey]: [] }));
  };

  const getCartQty = (productId: string): number => {
    const found = activeCart.find((i) => i.productId === productId);
    return found ? found.quantity : 0;
  };

  // ---- Copy helper ----
  const handleCopyText = (key: string, value: string, label: string) => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(value).catch(() => {});
    }
    setCopiedKey(key);
    showToast(`${label} disalin`);
    window.setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 2000);
  };

  // ---- Auth Handlers ----
  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const cleanEmail = authEmail.trim().toLowerCase();
    if (!cleanEmail || !authPassword) {
      setAuthError('Mohon isi alamat email dan kata sandi Anda.');
      return;
    }
    const found = users.find(
      (u) => u.email.toLowerCase() === cleanEmail && u.password === authPassword
    );
    if (!found) {
      setAuthError('Email atau kata sandi belum sesuai. Silakan coba lagi atau gunakan akun demo.');
      return;
    }
    setCurrentUserEmail(found.email);
    setPage('beranda');
    showToast(`Selamat datang kembali, ${found.name}!`);
  };

  const handleQuickDemoLogin = (demoEmail: string) => {
    setAuthError(null);
    const found = users.find((u) => u.email.toLowerCase() === demoEmail.toLowerCase());
    if (found) {
      setAuthEmail(found.email);
      setAuthPassword(found.password);
      setCurrentUserEmail(found.email);
      setPage('beranda');
      showToast(`Masuk sebagai ${found.name} (${found.role === 'reseller' ? 'Reseller' : 'Pelanggan'})`);
    }
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const cleanEmail = authEmail.trim().toLowerCase();
    const cleanName = regName.trim();
    const cleanPhone = regPhone.trim() || '081288990011';
    if (!cleanName || !cleanEmail || !authPassword) {
      setAuthError('Nama lengkap, email, dan kata sandi wajib diisi.');
      return;
    }
    if (authPassword.length < 4) {
      setAuthError('Kata sandi minimal 4 karakter.');
      return;
    }
    const exists = users.some((u) => u.email.toLowerCase() === cleanEmail);
    if (exists) {
      setAuthError('Email ini sudah terdaftar. Silakan masuk dengan akun tersebut.');
      return;
    }
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const newUser: UserAccount = {
      id: `usr-${Date.now()}`,
      name: cleanName,
      email: cleanEmail,
      password: authPassword,
      role: regRole,
      phone: cleanPhone,
      address: regAddress.trim() || 'Jl. Melati Raya No. 12, Jakarta',
      resellerCode: regRole === 'reseller' ? `DEFA-RES-${randomSuffix}` : undefined,
      createdAt: new Date().toISOString(),
    };
    setUsers((prev) => [...prev, newUser]);
    setCurrentUserEmail(newUser.email);
    setPage('beranda');
    showToast(`Akun ${regRole === 'reseller' ? 'Reseller' : 'Pelanggan'} berhasil dibuat!`);
  };

  const handleLogout = () => {
    setCurrentUserEmail(null);
    setAuthEmail('');
    setAuthPassword('');
    setPage('beranda');
  };

  // ---- Filtered Catalog Products ----
  const availableSubcategories = useMemo(() => {
    if (selectedCategory === 'Semua') {
      return CATEGORIES.flatMap((c) => c.subcategories);
    }
    const found = CATEGORIES.find((c) => c.name === selectedCategory);
    return found ? found.subcategories : [];
  }, [selectedCategory]);

  const filteredProducts = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    const role: UserRole = currentUser?.role || 'pelanggan';

    const list = PRODUCTS.filter((p) => {
      if (selectedCategory !== 'Semua' && p.category !== selectedCategory) return false;
      if (selectedSubcategory !== 'Semua' && p.subcategory !== selectedSubcategory) return false;
      if (q) {
        const hay = `${p.name} ${p.category} ${p.subcategory} ${p.description} ${p.material}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (catalogSort === 'termurah') {
      sorted.sort((a, b) => getEffectivePrice(a.price, role) - getEffectivePrice(b.price, role));
    } else if (catalogSort === 'termahal') {
      sorted.sort((a, b) => getEffectivePrice(b.price, role) - getEffectivePrice(a.price, role));
    } else if (catalogSort === 'promo') {
      sorted.sort((a, b) => Number(Boolean(b.isSale)) - Number(Boolean(a.isSale)));
    }
    return sorted;
  }, [catalogSearch, selectedCategory, selectedSubcategory, catalogSort, currentUser]);

  const openCatalogWithFilter = (catName: string, subName = 'Semua') => {
    setSelectedCategory(catName);
    setSelectedSubcategory(subName);
    setCatalogSearch('');
    setPage('katalog');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // ---- Order Creation & Payment Simulation ----
  const handlePlaceOrder = (e: React.FormEvent) => {
    e.preventDefault();
    setCoError(null);
    if (!currentUser) return;
    if (cartDetails.items.length === 0) {
      setCoError('Keranjang Anda masih kosong.');
      return;
    }
    if (!coName.trim() || !coPhone.trim() || !coAddress.trim()) {
      setCoError('Mohon lengkapi nama penerima, nomor telepon, dan alamat pengiriman.');
      return;
    }

    // Update user's saved phone & address for convenience
    setUsers((prev) =>
      prev.map((u) =>
        u.email.toLowerCase() === currentUser.email.toLowerCase()
          ? { ...u, phone: coPhone.trim(), address: coAddress.trim() }
          : u
      )
    );

    const orderNum = Math.floor(100000 + Math.random() * 900000);
    const orderId = `DF-${orderNum}`;
    const vaNumber =
      coPayment === 'va' ? createVirtualAccountFromPhone(coPhone.trim(), coBank) : undefined;

    const newOrder: Order = {
      id: orderId,
      userEmail: currentUser.email,
      userRole: currentUser.role,
      recipientName: coName.trim(),
      phone: coPhone.trim(),
      address: coAddress.trim(),
      notes: coNotes.trim(),
      items: cartDetails.items.map((item) => ({
        productId: item.product.id,
        name: item.product.name,
        emoji: item.product.emoji,
        category: item.product.category,
        subcategory: item.product.subcategory,
        normalPrice: item.normalPrice,
        unitPrice: item.unitPrice,
        quantity: item.quantity,
      })),
      subtotal: cartDetails.subtotal,
      normalSubtotal: cartDetails.normalSubtotal,
      resellerSavings: cartDetails.resellerSavings,
      shippingCost: cartDetails.shippingCost,
      total: cartDetails.grandTotal,
      paymentMethod: coPayment,
      bankChoice: coPayment === 'transfer' || coPayment === 'va' ? coBank : undefined,
      vaNumber,
      status: 'menunggu_pembayaran',
      createdAt: new Date().toISOString(),
    };

    setOrders((prev) => [newOrder, ...prev]);
    clearActiveCart();
    setCoNotes('');
    setHighlightedOrderId(orderId);
    setPage('pesanan');
    showToast(`Pesanan #${orderId} berhasil dibuat!`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSimulatePayment = (orderId: string) => {
    setOrders((prev) =>
      prev.map((ord) => {
        if (ord.id !== orderId) return ord;
        const nextStatus: OrderStatus =
          ord.status === 'menunggu_pembayaran' ? 'dibayar' : 'selesai';
        return {
          ...ord,
          status: nextStatus,
          paidAt: ord.paidAt || new Date().toISOString(),
        };
      })
    );
    showToast(`Pembayaran pesanan #${orderId} berhasil disimulasikan!`);
  };

  // ---- User Orders & Reseller Metrics ----
  const userOrders = useMemo(() => {
    if (!currentUser) return [];
    return orders.filter(
      (o) => o.userEmail.toLowerCase() === currentUser.email.toLowerCase()
    );
  }, [orders, currentUser]);

  const resellerMetrics = useMemo(() => {
    const orderCount = userOrders.length;
    const paidCount = userOrders.filter((o) => o.status !== 'menunggu_pembayaran').length;
    const totalSpend = userOrders.reduce((acc, o) => acc + o.total, 0);
    const totalSavings = userOrders.reduce((acc, o) => acc + o.resellerSavings, 0);
    return { orderCount, paidCount, totalSpend, totalSavings };
  }, [userOrders]);

  const filteredResellerPriceList = useMemo(() => {
    const q = resellerSearch.trim().toLowerCase();
    return PRODUCTS.filter((p) => {
      if (resellerCatFilter !== 'Semua' && p.category !== resellerCatFilter) return false;
      if (q) {
        const hay = `${p.name} ${p.category} ${p.subcategory}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [resellerSearch, resellerCatFilter]);

  // ============================================================================
  // AUTH SCREEN (WHEN NOT LOGGED IN)
  // ============================================================================

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-[#F5ECDD] text-[#2C2119] flex flex-col justify-between">
        {/* Top Wordmark Header */}
        <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-8 px-6 py-5 border-b border-[#E4D6C0]">
          <span className="font-display text-2xl font-bold tracking-tight text-[#2C2119] whitespace-nowrap shrink-0">
            Defa Shop
          </span>
          <nav className="hidden sm:flex items-center gap-6 text-sm text-[#6E5C4F]">
            <span className="whitespace-nowrap shrink-0">6 Kategori Rumah Tangga</span>
            <span aria-hidden="true">·</span>
            <span className="whitespace-nowrap shrink-0">46 Koleksi Pilihan</span>
            <span aria-hidden="true">·</span>
            <span className="whitespace-nowrap shrink-0">Gratis Ongkir Mulai {formatRupiah(FREE_SHIPPING_MIN)}</span>
          </nav>
          <button
            type="button"
            onClick={() => setAuthMode(authMode === 'masuk' ? 'daftar' : 'masuk')}
            className="rounded-lg border border-[#9A5B2E] px-4 py-2 text-sm font-semibold text-[#9A5B2E] hover:bg-[#9A5B2E] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {authMode === 'masuk' ? 'Daftar Akun' : 'Masuk Akun'}
          </button>
        </header>

        {/* Main Split Content */}
        <main className="mx-auto grid w-full max-w-6xl grid-cols-1 items-stretch gap-10 px-6 py-10 lg:grid-cols-12 lg:py-14">
          {/* Left Editorial Showcase */}
          <section className="flex flex-col justify-between lg:col-span-7">
            <div>
              <p className="text-sm font-semibold text-[#5F7250]">
                Perabotan Rumah Tangga & Kebutuhan Harian
              </p>
              <h1
                className="mt-3 font-display text-4xl font-bold leading-tight text-[#2C2119] sm:text-5xl"
                style={{ textWrap: 'balance' }}
              >
                Rumah terasa lebih hangat dari dapur hingga teras belakang.
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-[#5C4B3E]">
                Temukan 46 perlengkapan pilihan untuk memasak, menata ruang keluarga, merawat kamar
                mandi, hingga berkebun santai. Tersedia akun Pelanggan reguler serta kemitraan
                Reseller dengan potongan harga langsung 15%.
              </p>

              {/* Category Highlights Preview */}
              <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3">
                {CATEGORIES.map((cat) => (
                  <div
                    key={cat.name}
                    className="rounded-xl border border-[#E4D6C0] bg-[#FBF7F0] p-4"
                  >
                    <div className="text-2xl" aria-hidden="true">
                      {cat.emoji}
                    </div>
                    <h2 className="mt-2 font-display text-base font-semibold text-[#2C2119]">
                      {cat.name}
                    </h2>
                    <p className="mt-0.5 text-xs text-[#6E5C4F] tabular-nums">
                      {cat.subcategories.length} subkategori
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Demo Login Box */}
            <div className="mt-8 rounded-xl border border-[#D8C7AE] bg-[#EFE4D0]/70 p-5">
              <p className="text-sm font-semibold text-[#2C2119]">
                Coba langsung dengan Akun Demo (kata sandi: <span className="font-mono">demo123</span>)
              </p>
              <p className="mt-1 text-xs text-[#6E5C4F]">
                Klik salah satu tombol di bawah untuk langsung masuk tanpa mengetik manual:
              </p>
              <div className="mt-3 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => handleQuickDemoLogin('pelanggan@defa.shop')}
                  className="rounded-lg bg-[#9A5B2E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#824B24] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Masuk Demo Pelanggan (pelanggan@defa.shop)
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickDemoLogin('reseller@defa.shop')}
                  className="rounded-lg bg-[#5F7250] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#4D5D40] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Masuk Demo Reseller -15% (reseller@defa.shop)
                </button>
              </div>
            </div>
          </section>

          {/* Right Auth Form Card */}
          <section className="lg:col-span-5">
            <div className="rounded-2xl border border-[#E4D6C0] bg-[#FBF7F0] p-6 sm:p-8">
              {/* Segmented Tab Switch */}
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#EFE4D0] p-1">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('masuk');
                    setAuthError(null);
                  }}
                  className={`rounded-lg py-2.5 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    authMode === 'masuk'
                      ? 'bg-[#FBF7F0] text-[#2C2119] shadow-xs'
                      : 'text-[#6E5C4F] hover:text-[#2C2119]'
                  }`}
                >
                  Masuk
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('daftar');
                    setAuthError(null);
                  }}
                  className={`rounded-lg py-2.5 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    authMode === 'daftar'
                      ? 'bg-[#FBF7F0] text-[#2C2119] shadow-xs'
                      : 'text-[#6E5C4F] hover:text-[#2C2119]'
                  }`}
                >
                  Daftar Baru
                </button>
              </div>

              <div className="mt-6">
                <h2 className="font-display text-2xl font-bold text-[#2C2119]">
                  {authMode === 'masuk' ? 'Selamat datang di Defa Shop' : 'Buat akun Defa Shop'}
                </h2>
                <p className="mt-1 text-sm text-[#6E5C4F]">
                  {authMode === 'masuk'
                    ? 'Masuk menggunakan email dan kata sandi untuk mulai berbelanja.'
                    : 'Pilih peran Pelanggan untuk belanja rumah atau Reseller untuk potongan 15%.'}
                </p>
              </div>

              {authError && (
                <div
                  role="alert"
                  className="mt-4 rounded-lg border border-[#C97B63] bg-[#FDF1ED] px-4 py-3 text-sm text-[#8C331A]"
                >
                  {authError}
                </div>
              )}

              {authMode === 'masuk' ? (
                <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4">
                  <div>
                    <label
                      htmlFor="login-email"
                      className="block text-sm font-semibold text-[#2C2119]"
                    >
                      Alamat Email
                    </label>
                    <input
                      id="login-email"
                      type="email"
                      required
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      placeholder="pelanggan@defa.shop"
                      className="mt-1.5 w-full rounded-lg border border-[#D8C7AE] bg-white px-3.5 py-2.5 text-sm text-[#2C2119] placeholder:text-[#A39282] focus:border-[#9A5B2E] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="login-password"
                      className="block text-sm font-semibold text-[#2C2119]"
                    >
                      Kata Sandi
                    </label>
                    <div className="relative mt-1.5">
                      <input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={authPassword}
                        onChange={(e) => setAuthPassword(e.target.value)}
                        placeholder="Masukkan kata sandi"
                        className="w-full rounded-lg border border-[#D8C7AE] bg-white py-2.5 pr-10 pl-3.5 text-sm text-[#2C2119] placeholder:text-[#A39282] focus:border-[#9A5B2E] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((s) => !s)}
                        aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                        className="absolute inset-y-0 right-0 flex items-center px-3 text-[#6E5C4F] hover:text-[#2C2119] cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-[#9A5B2E] px-5 py-3 text-sm font-semibold text-white hover:bg-[#824B24] transition-colors cursor-pointer"
                  >
                    <span>Masuk Sekarang</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
              ) : (
                <form onSubmit={handleRegisterSubmit} className="mt-6 space-y-4">
                  <div>
                    <span className="block text-sm font-semibold text-[#2C2119]">
                      Pilih Peran Akun
                    </span>
                    <div className="mt-1.5 grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setRegRole('pelanggan')}
                        className={`rounded-lg border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                          regRole === 'pelanggan'
                            ? 'border-[#9A5B2E] bg-[#9A5B2E]/10 text-[#2C2119]'
                            : 'border-[#D8C7AE] bg-white text-[#6E5C4F]'
                        }`}
                      >
                        <p className="text-sm font-semibold">Pelanggan</p>
                        <p className="text-xs text-[#6E5C4F]">Belanja rumah tangga</p>
                      </button>
                      <button
                        type="button"
                        onClick={() => setRegRole('reseller')}
                        className={`rounded-lg border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                          regRole === 'reseller'
                            ? 'border-[#5F7250] bg-[#5F7250]/12 text-[#2C2119]'
                            : 'border-[#D8C7AE] bg-white text-[#6E5C4F]'
                        }`}
                      >
                        <p className="text-sm font-semibold text-[#47573B]">Reseller</p>
                        <p className="text-xs text-[#6E5C4F]">Harga hemat 15%</p>
                      </button>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="reg-name"
                      className="block text-sm font-semibold text-[#2C2119]"
                    >
                      Nama Lengkap
                    </label>
                    <input
                      id="reg-name"
                      type="text"
                      required
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="Contoh: Rina Wulandari"
                      className="mt-1.5 w-full rounded-lg border border-[#D8C7AE] bg-white px-3.5 py-2.5 text-sm text-[#2C2119] placeholder:text-[#A39282] focus:border-[#9A5B2E] focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="reg-email"
                        className="block text-sm font-semibold text-[#2C2119]"
                      >
                        Alamat Email
                      </label>
                      <input
                        id="reg-email"
                        type="email"
                        required
                        value={authEmail}
                        onChange={(e) => setAuthEmail(e.target.value)}
                        placeholder="nama@email.com"
                        className="mt-1.5 w-full rounded-lg border border-[#D8C7AE] bg-white px-3.5 py-2.5 text-sm text-[#2C2119] placeholder:text-[#A39282] focus:border-[#9A5B2E] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="reg-phone"
                        className="block text-sm font-semibold text-[#2C2119]"
                      >
                        No. Telepon
                      </label>
                      <input
                        id="reg-phone"
                        type="tel"
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value)}
                        placeholder="081234567890"
                        className="mt-1.5 w-full rounded-lg border border-[#D8C7AE] bg-white px-3.5 py-2.5 text-sm text-[#2C2119] placeholder:text-[#A39282] focus:border-[#9A5B2E] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="reg-password"
                      className="block text-sm font-semibold text-[#2C2119]"
                    >
                      Kata Sandi
                    </label>
                    <input
                      id="reg-password"
                      type="password"
                      required
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      placeholder="Minimal 4 karakter"
                      className="mt-1.5 w-full rounded-lg border border-[#D8C7AE] bg-white px-3.5 py-2.5 text-sm text-[#2C2119] placeholder:text-[#A39282] focus:border-[#9A5B2E] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="reg-address"
                      className="block text-sm font-semibold text-[#2C2119]"
                    >
                      Alamat Pengiriman (Opsional)
                    </label>
                    <input
                      id="reg-address"
                      type="text"
                      value={regAddress}
                      onChange={(e) => setRegAddress(e.target.value)}
                      placeholder="Nama jalan, nomor rumah, kota"
                      className="mt-1.5 w-full rounded-lg border border-[#D8C7AE] bg-white px-3.5 py-2.5 text-sm text-[#2C2119] placeholder:text-[#A39282] focus:border-[#9A5B2E] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className={`mt-2 flex w-full items-center justify-center gap-2 rounded-lg px-5 py-3 text-sm font-semibold text-white transition-colors cursor-pointer ${
                      regRole === 'reseller'
                        ? 'bg-[#5F7250] hover:bg-[#4E5E41]'
                        : 'bg-[#9A5B2E] hover:bg-[#824B24]'
                    }`}
                  >
                    <span>
                      Daftar sebagai {regRole === 'reseller' ? 'Mitra Reseller' : 'Pelanggan'}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
              )}
            </div>
          </section>
        </main>

        <footer className="border-t border-[#E4D6C0] py-6 text-center text-xs text-[#6E5C4F]">
          <p>Defa Shop · Toko Perabotan Rumah Tangga Indonesia · Data tersimpan aman di peramban Anda</p>
        </footer>
      </div>
    );
  }

  // ============================================================================
  // AUTHENTICATED STOREFRONT HELPERS & PRODUCT CARD RENDERER
  // ============================================================================

  const isReseller = currentUser.role === 'reseller';

  const renderProductCard = (product: Product) => {
    const effectivePrice = getEffectivePrice(product.price, currentUser.role);
    const qtyInCart = getCartQty(product.id);

    // Status kicker text (unboxed metadata per zero-pill discipline)
    const statusParts: string[] = [product.subcategory];
    if (product.isSale) statusParts.push('Promo');
    if (product.isNew) statusParts.push('Baru');

    return (
      <article
        key={product.id}
        className="group flex flex-col justify-between rounded-xl border border-[#E4D6C0] bg-[#FBF7F0] p-4 transition-transform duration-150 hover:-translate-y-0.5 hover:shadow-md"
      >
        <div>
          {/* Product Emoji Showcase (4:3 visual ratio) */}
          <button
            type="button"
            onClick={() => setSelectedProductModal(product)}
            className="flex aspect-4/3 w-full items-center justify-center rounded-lg bg-[#EFE4D0]/75 text-6xl transition-colors group-hover:bg-[#EADBC2] cursor-pointer"
            aria-label={`Lihat detail ${product.name}`}
          >
            <span role="img" aria-label={product.subcategory}>
              {product.emoji}
            </span>
          </button>

          {/* Clean unboxed metadata */}
          <div className="mt-3.5 flex flex-wrap items-center gap-1.5 text-xs text-[#6E5C4F]">
            <span>{product.category}</span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-[#5F7250]">{statusParts.join(' · ')}</span>
          </div>

          {/* Product Name */}
          <h3 className="mt-1 font-sans text-base font-bold leading-snug text-[#2C2119]">
            <button
              type="button"
              onClick={() => setSelectedProductModal(product)}
              className="text-left hover:text-[#9A5B2E] transition-colors cursor-pointer"
            >
              {product.name}
            </button>
          </h3>

          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#6E5C4F]">
            {product.description}
          </p>
        </div>

        {/* Price & Action Footer */}
        <div className="mt-4 border-t border-[#ECE0CE] pt-3">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              {isReseller ? (
                <>
                  <p className="text-xs text-[#8C7A6B] line-through tabular-nums">
                    {formatRupiah(product.price)}
                  </p>
                  <p className="text-base font-bold text-[#5F7250] tabular-nums">
                    {formatRupiah(effectivePrice)}
                  </p>
                </>
              ) : product.originalPrice ? (
                <>
                  <p className="text-xs text-[#8C7A6B] line-through tabular-nums">
                    {formatRupiah(product.originalPrice)}
                  </p>
                  <p className="text-base font-bold text-[#9A5B2E] tabular-nums">
                    {formatRupiah(effectivePrice)}
                  </p>
                </>
              ) : (
                <p className="text-base font-bold text-[#2C2119] tabular-nums">
                  {formatRupiah(effectivePrice)}
                </p>
              )}
            </div>
            {isReseller && (
              <span className="text-xs font-semibold text-[#5F7250] whitespace-nowrap">
                Hemat 15%
              </span>
            )}
          </div>

          <div className="mt-3">
            {qtyInCart === 0 ? (
              <button
                type="button"
                onClick={() => handleAddToCart(product, 1)}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#9A5B2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#824B24] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Tambah ke Keranjang</span>
              </button>
            ) : (
              <div className="flex items-center justify-between rounded-lg border border-[#9A5B2E]/40 bg-[#F5ECDD] px-2 py-1">
                <button
                  type="button"
                  onClick={() => updateCartQuantity(product.id, -1)}
                  aria-label="Kurangi jumlah"
                  className="flex h-7 w-7 items-center justify-center rounded-md bg-white text-[#2C2119] hover:bg-[#EFE4D0] transition-colors cursor-pointer"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="text-xs font-bold text-[#2C2119] tabular-nums">
                  {qtyInCart} di keranjang
                </span>
                <button
                  type="button"
                  onClick={() => updateCartQuantity(product.id, 1)}
                  aria-label="Tambah jumlah"
                  className="flex h-7 w-7 items-center justify-center rounded-md bg-[#9A5B2E] text-white hover:bg-[#824B24] transition-colors cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </article>
    );
  };

  // ============================================================================
  // AUTHENTICATED LAYOUT & PAGES
  // ============================================================================

  const navItems: { id: PageView; label: string }[] = [
    { id: 'beranda', label: 'Beranda' },
    { id: 'katalog', label: 'Katalog' },
    { id: 'pesanan', label: `Pesanan (${userOrders.length})` },
    ...(isReseller ? [{ id: 'reseller' as PageView, label: 'Reseller' }] : []),
  ];

  const featuredProducts = PRODUCTS.filter((p) =>
    homeTab === 'sale' ? Boolean(p.isSale) : Boolean(p.isNew)
  );

  return (
    <div className="min-h-screen bg-[#F5ECDD] text-[#2C2119] flex flex-col">
      {/* Top Bar Contract: 3 Clean Zones (Brand — Nav Links — 1 Primary Action) */}
      <header className="sticky top-0 z-30 border-b border-[#E4D6C0] bg-[#F5ECDD]/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-3.5">
          {/* Zone 1: Single text element Brand Wordmark */}
          <button
            type="button"
            onClick={() => setPage('beranda')}
            className="font-display text-xl font-bold tracking-tight text-[#2C2119] whitespace-nowrap shrink-0 cursor-pointer sm:text-2xl"
          >
            Defa Shop
          </button>

          {/* Zone 2: 4 Concise Single-Line Nav Links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-[#6E5C4F]">
            {navItems.map((item) => {
              const active = page === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setPage(item.id)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-b-2 border-[#9A5B2E] text-[#2C2119]'
                      : 'hover:text-[#2C2119]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action Button (Keranjang) */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setPage('keranjang')}
              className="flex items-center gap-2 rounded-lg bg-[#9A5B2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#824B24] transition-colors whitespace-nowrap shrink-0 cursor-pointer sm:text-sm"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="tabular-nums">Keranjang ({cartDetails.totalItems})</span>
            </button>
          </div>
        </div>
      </header>

      {/* Non-sticky Account Utility Strip & Mobile Nav (keeps sticky height < 60px on mobile) */}
      <div className="border-b border-[#E4D6C0] bg-[#EFE4D0]/65">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-2.5 text-xs text-[#5C4B3E]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-[#2C2119]">{currentUser.name}</span>
            <span aria-hidden="true">·</span>
            <span>
              {isReseller
                ? `Mitra Reseller (${currentUser.resellerCode || 'DEFA-RES'}) · Diskon 15% aktif`
                : 'Akun Pelanggan · Gratis ongkir pesanan ≥ Rp300.000'}
            </span>
          </div>

          <div className="flex items-center gap-4">
            <span className="hidden sm:inline text-[#6E5C4F]">{currentUser.email}</span>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 font-semibold text-[#9A5B2E] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        </div>

        {/* Mobile Page Navigation Bar */}
        <nav className="flex md:hidden items-center gap-2 overflow-x-auto border-t border-[#E4D6C0] px-6 py-2">
          {navItems.map((item) => {
            const active = page === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setPage(item.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#9A5B2E] text-white'
                    : 'bg-[#FBF7F0] text-[#5C4B3E] hover:text-[#2C2119]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Inline Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          className="fixed right-5 bottom-5 z-50 flex items-center gap-2.5 rounded-xl border border-[#5F7250] bg-[#2C2119] px-4 py-3 text-sm font-medium text-[#F5ECDD] shadow-lg"
        >
          <Check className="h-4 w-4 text-[#A9C296] shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ==================================================================== */}
      {/* PAGE 1: BERANDA                                                      */}
      {/* ==================================================================== */}
      {page === 'beranda' && (
        <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8 sm:py-10 space-y-12">
          {/* Section 1: Greeting & Warm Storefront Hero */}
          <section className="grid grid-cols-1 items-stretch gap-8 rounded-2xl border border-[#E4D6C0] bg-[#FBF7F0] p-6 sm:p-10 lg:grid-cols-12">
            <div className="flex flex-col justify-between lg:col-span-7">
              <div>
                <p className="text-sm font-semibold text-[#5F7250]">
                  Halo, {currentUser.name} ·{' '}
                  {isReseller
                    ? 'Harga Reseller 15% lebih hemat sudah diterapkan'
                    : 'Selamat berbelanja kebutuhan rumah'}
                </p>
                <h1
                  className="mt-2 font-display text-3xl font-bold leading-tight text-[#2C2119] sm:text-4xl"
                  style={{ textWrap: 'balance' }}
                >
                  Perabot hangat dan fungsional untuk setiap sudut rumah Anda.
                </h1>
                <p className="mt-3 max-w-xl text-base leading-relaxed text-[#5C4B3E]">
                  Mulai dari panci keramik untuk makan malam keluarga, air fryer hemat listrik,
                  hingga rak tanaman teras. Pengiriman ke seluruh Indonesia dengan ongkir ringan{' '}
                  {formatRupiah(STANDARD_SHIPPING)} dan gratis ongkir untuk belanja mulai{' '}
                  {formatRupiah(FREE_SHIPPING_MIN)}.
                </p>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => openCatalogWithFilter('Semua', 'Semua')}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#9A5B2E] px-5 py-3 text-sm font-semibold text-white hover:bg-[#824B24] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <span>Jelajahi 46 Produk</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                {isReseller && (
                  <button
                    type="button"
                    onClick={() => setPage('reseller')}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#5F7250] bg-[#5F7250]/10 px-5 py-3 text-sm font-semibold text-[#47573B] hover:bg-[#5F7250] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Store className="h-4 w-4" />
                    <span>Buka Halaman Reseller</span>
                  </button>
                )}
              </div>
            </div>

            {/* Right Visual Collage Card */}
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#EFE4D0]/80 p-4 lg:col-span-5">
              {[
                { emoji: '🍳', title: 'Cookware Granit', sub: 'Home Kitchen', cat: 'Home Kitchen' },
                { emoji: '🍟', title: 'Air Fryer 4.5L', sub: 'Home Appliances', cat: 'Home Appliances' },
                { emoji: '🛋️', title: 'Bean Bag & Pouff', sub: 'Home And Living', cat: 'Home And Living' },
                { emoji: '🪴', title: 'Standing Pot Kayu', sub: 'Gardening', cat: 'Gardening' },
              ].map((spot) => (
                <button
                  key={spot.title}
                  type="button"
                  onClick={() => openCatalogWithFilter(spot.cat)}
                  className="flex flex-col items-center justify-center rounded-lg bg-[#FBF7F0] p-4 text-center hover:bg-white transition-colors cursor-pointer"
                >
                  <span className="text-4xl" aria-hidden="true">
                    {spot.emoji}
                  </span>
                  <span className="mt-2 text-xs font-bold text-[#2C2119]">{spot.title}</span>
                  <span className="text-[11px] text-[#6E5C4F]">{spot.sub}</span>
                </button>
              ))}
            </div>
          </section>

          {/* Section 2: Jelajahi Kategori */}
          <section>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#2C2119]">
                  Kategori Ruangan & Kebutuhan
                </h2>
                <p className="mt-1 text-sm text-[#6E5C4F]">
                  Pilih kategori untuk menyaring langsung subkategori perlengkapan yang Anda cari.
                </p>
              </div>
              <button
                type="button"
                onClick={() => openCatalogWithFilter('Semua', 'Semua')}
                className="text-sm font-semibold text-[#9A5B2E] hover:underline whitespace-nowrap cursor-pointer"
              >
                Lihat seluruh katalog →
              </button>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {CATEGORIES.map((cat) => (
                <div
                  key={cat.name}
                  className="flex flex-col justify-between rounded-xl border border-[#E4D6C0] bg-[#FBF7F0] p-5"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-3xl" aria-hidden="true">
                        {cat.emoji}
                      </span>
                      <span className="text-xs text-[#6E5C4F] tabular-nums">
                        {cat.subcategories.length} subkategori
                      </span>
                    </div>
                    <h3 className="mt-3 font-display text-lg font-bold text-[#2C2119]">
                      <button
                        type="button"
                        onClick={() => openCatalogWithFilter(cat.name)}
                        className="text-left hover:text-[#9A5B2E] transition-colors cursor-pointer"
                      >
                        {cat.name}
                      </button>
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#6E5C4F]">{cat.tagline}</p>
                  </div>

                  <div className="mt-4 border-t border-[#ECE0CE] pt-3">
                    <div className="flex flex-wrap gap-x-2 gap-y-1 text-xs text-[#5C4B3E]">
                      {cat.subcategories.slice(0, 4).map((sub, idx) => (
                        <React.Fragment key={sub}>
                          {idx > 0 && <span aria-hidden="true">·</span>}
                          <button
                            type="button"
                            onClick={() => openCatalogWithFilter(cat.name, sub)}
                            className="hover:text-[#9A5B2E] hover:underline cursor-pointer"
                          >
                            {sub}
                          </button>
                        </React.Fragment>
                      ))}
                      {cat.subcategories.length > 4 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <button
                            type="button"
                            onClick={() => openCatalogWithFilter(cat.name)}
                            className="font-semibold text-[#9A5B2E] hover:underline cursor-pointer"
                          >
                            +{cat.subcategories.length - 4} lainnya
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Section 3: Produk Sale & Koleksi Baru */}
          <section>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#2C2119]">
                  Pilihan Minggu Ini
                </h2>
                <p className="mt-1 text-sm text-[#6E5C4F]">
                  Perabot favorit yang sedang promo spesial maupun koleksi terbaru di Defa Shop.
                </p>
              </div>

              {/* Interactive Segmented Control */}
              <div className="inline-flex items-center gap-1 rounded-xl bg-[#EFE4D0] p-1">
                <button
                  type="button"
                  onClick={() => setHomeTab('sale')}
                  className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    homeTab === 'sale'
                      ? 'bg-[#FBF7F0] text-[#2C2119] shadow-xs'
                      : 'text-[#6E5C4F] hover:text-[#2C2119]'
                  }`}
                >
                  Sedang Promo ({PRODUCTS.filter((p) => p.isSale).length})
                </button>
                <button
                  type="button"
                  onClick={() => setHomeTab('new')}
                  className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    homeTab === 'new'
                      ? 'bg-[#FBF7F0] text-[#2C2119] shadow-xs'
                      : 'text-[#6E5C4F] hover:text-[#2C2119]'
                  }`}
                >
                  Produk Baru ({PRODUCTS.filter((p) => p.isNew).length})
                </button>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featuredProducts.map((product) => renderProductCard(product))}
            </div>
          </section>
        </main>
      )}

      {/* ==================================================================== */}
      {/* PAGE 2: KATALOG                                                      */}
      {/* ==================================================================== */}
      {page === 'katalog' && (
        <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8 sm:py-10">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E4D6C0] pb-6">
            <div>
              <h1 className="font-display text-3xl font-bold text-[#2C2119]">
                Katalog Perabotan Rumah
              </h1>
              <p className="mt-1 text-sm text-[#6E5C4F]">
                Menampilkan <span className="font-semibold text-[#2C2119] tabular-nums">{filteredProducts.length}</span> dari{' '}
                <span className="tabular-nums">{PRODUCTS.length}</span> produk contoh lengkap di 6 kategori.
              </p>
            </div>

            {/* Search & Sort Controls */}
            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <div className="relative min-w-[250px]">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8C7A6B]" />
                <input
                  type="search"
                  value={catalogSearch}
                  onChange={(e) => setCatalogSearch(e.target.value)}
                  placeholder="Cari panci, blender, handuk..."
                  aria-label="Cari produk di katalog"
                  className="w-full rounded-lg border border-[#D8C7AE] bg-[#FBF7F0] py-2.5 pr-4 pl-10 text-sm text-[#2C2119] placeholder:text-[#A39282] focus:border-[#9A5B2E] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-[#6E5C4F] shrink-0" />
                <select
                  value={catalogSort}
                  onChange={(e) => setCatalogSort(e.target.value as typeof catalogSort)}
                  aria-label="Urutkan produk"
                  className="rounded-lg border border-[#D8C7AE] bg-[#FBF7F0] px-3 py-2.5 text-sm text-[#2C2119] focus:border-[#9A5B2E] focus:outline-none"
                >
                  <option value="pilihan">Urutan Pilihan</option>
                  <option value="termurah">Harga Termurah</option>
                  <option value="termahal">Harga Termahal</option>
                  <option value="promo">Sedang Promo</option>
                </select>
              </div>
            </div>
          </div>

          {/* Two-Column Sidebar + Product Grid */}
          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Sidebar Filters */}
            <aside className="space-y-6 lg:col-span-3">
              <div className="rounded-xl border border-[#E4D6C0] bg-[#FBF7F0] p-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-[#2C2119]">Kategori</h2>
                  {(selectedCategory !== 'Semua' ||
                    selectedSubcategory !== 'Semua' ||
                    catalogSearch) && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategory('Semua');
                        setSelectedSubcategory('Semua');
                        setCatalogSearch('');
                      }}
                      className="text-xs font-semibold text-[#9A5B2E] hover:underline cursor-pointer"
                    >
                      Reset
                    </button>
                  )}
                </div>

                <div className="mt-3 space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('Semua');
                      setSelectedSubcategory('Semua');
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors cursor-pointer ${
                      selectedCategory === 'Semua'
                        ? 'bg-[#9A5B2E] font-semibold text-white'
                        : 'text-[#5C4B3E] hover:bg-[#EFE4D0]'
                    }`}
                  >
                    <span>Semua Kategori</span>
                    <span className="text-xs tabular-nums">{PRODUCTS.length}</span>
                  </button>

                  {CATEGORIES.map((cat) => {
                    const active = selectedCategory === cat.name;
                    return (
                      <button
                        key={cat.name}
                        type="button"
                        onClick={() => {
                          setSelectedCategory(cat.name);
                          setSelectedSubcategory('Semua');
                        }}
                        className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#9A5B2E] font-semibold text-white'
                            : 'text-[#5C4B3E] hover:bg-[#EFE4D0]'
                        }`}
                      >
                        <span className="truncate">{cat.name}</span>
                        <span className="text-xs tabular-nums">{cat.subcategories.length}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Subcategory Filter */}
              <div className="rounded-xl border border-[#E4D6C0] bg-[#FBF7F0] p-5">
                <h2 className="font-display text-base font-bold text-[#2C2119]">
                  Subkategori {selectedCategory !== 'Semua' ? `· ${selectedCategory}` : ''}
                </h2>
                <div className="mt-3 max-h-80 space-y-1 overflow-y-auto pr-1">
                  <button
                    type="button"
                    onClick={() => setSelectedSubcategory('Semua')}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-left text-xs transition-colors cursor-pointer ${
                      selectedSubcategory === 'Semua'
                        ? 'bg-[#5F7250] font-semibold text-white'
                        : 'text-[#5C4B3E] hover:bg-[#EFE4D0]'
                    }`}
                  >
                    <span>Semua Subkategori</span>
                    <span className="tabular-nums">{availableSubcategories.length}</span>
                  </button>
                  {availableSubcategories.map((sub) => {
                    const active = selectedSubcategory === sub;
                    return (
                      <button
                        key={sub}
                        type="button"
                        onClick={() => setSelectedSubcategory(sub)}
                        className={`block w-full rounded-lg px-3 py-1.5 text-left text-xs transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#5F7250] font-semibold text-white'
                            : 'text-[#5C4B3E] hover:bg-[#EFE4D0]'
                        }`}
                      >
                        {sub}
                      </button>
                    );
                  })}
                </div>
              </div>
            </aside>

            {/* Product Grid */}
            <section className="lg:col-span-9">
              {filteredProducts.length === 0 ? (
                <div className="rounded-2xl border border-[#E4D6C0] bg-[#FBF7F0] p-12 text-center">
                  <p className="text-4xl" aria-hidden="true">
                    🧺
                  </p>
                  <h3 className="mt-3 font-display text-xl font-bold text-[#2C2119]">
                    Produk belum ditemukan
                  </h3>
                  <p className="mt-1 text-sm text-[#6E5C4F]">
                    Coba kata kunci lain atau hapus saringan kategori yang sedang aktif.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('Semua');
                      setSelectedSubcategory('Semua');
                      setCatalogSearch('');
                    }}
                    className="mt-5 rounded-lg bg-[#9A5B2E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#824B24] transition-colors cursor-pointer"
                  >
                    Tampilkan Semua Produk
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                  {filteredProducts.map((product) => renderProductCard(product))}
                </div>
              )}
            </section>
          </div>
        </main>
      )}

      {/* ==================================================================== */}
      {/* PAGE 3: KERANJANG                                                    */}
      {/* ==================================================================== */}
      {page === 'keranjang' && (
        <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8 sm:py-10">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E4D6C0] pb-6">
            <div>
              <h1 className="font-display text-3xl font-bold text-[#2C2119]">Keranjang Belanja</h1>
              <p className="mt-1 text-sm text-[#6E5C4F]">
                Periksa kembali jumlah barang sebelum melanjutkan ke pengiriman & pembayaran.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPage('katalog')}
              className="text-sm font-semibold text-[#9A5B2E] hover:underline whitespace-nowrap cursor-pointer"
            >
              + Tambah barang lainnya
            </button>
          </div>

          {cartDetails.items.length === 0 ? (
            <div className="mt-10 rounded-2xl border border-[#E4D6C0] bg-[#FBF7F0] p-12 text-center">
              <p className="text-5xl" aria-hidden="true">
                🛒
              </p>
              <h2 className="mt-4 font-display text-2xl font-bold text-[#2C2119]">
                Keranjang Anda masih kosong
              </h2>
              <p className="mt-2 text-sm text-[#6E5C4F]">
                Mari pilih perabot dapur, kamar mandi, atau ruang keluarga favorit Anda di katalog.
              </p>
              <button
                type="button"
                onClick={() => setPage('katalog')}
                className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#9A5B2E] px-6 py-3 text-sm font-semibold text-white hover:bg-[#824B24] transition-colors cursor-pointer"
              >
                <span>Mulai Belanja</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
              {/* Itemized List */}
              <section className="space-y-4 lg:col-span-8">
                {/* Free shipping progress banner */}
                <div className="rounded-xl border border-[#D8C7AE] bg-[#EFE4D0]/75 p-4 text-sm">
                  {cartDetails.remainingForFreeShipping === 0 ? (
                    <p className="font-semibold text-[#47573B]">
                      Selamat! Belanjaan Anda mencapai {formatRupiah(FREE_SHIPPING_MIN)} dan
                      mendapat Gratis Ongkir.
                    </p>
                  ) : (
                    <p className="text-[#5C4B3E]">
                      Tambah{' '}
                      <span className="font-bold text-[#9A5B2E] tabular-nums">
                        {formatRupiah(cartDetails.remainingForFreeShipping)}
                      </span>{' '}
                      lagi untuk menikmati <span className="font-semibold">Gratis Ongkir</span>{' '}
                      (ongkir normal {formatRupiah(STANDARD_SHIPPING)}).
                    </p>
                  )}
                </div>

                {cartDetails.items.map((item) => (
                  <div
                    key={item.product.id}
                    className="flex flex-col justify-between gap-4 rounded-xl border border-[#E4D6C0] bg-[#FBF7F0] p-4 sm:flex-row sm:items-center"
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-[#EFE4D0] text-3xl">
                        <span role="img" aria-label={item.product.subcategory}>
                          {item.product.emoji}
                        </span>
                      </div>
                      <div>
                        <p className="text-xs text-[#6E5C4F]">
                          {item.product.category} · {item.product.subcategory}
                        </p>
                        <h3 className="font-sans text-base font-bold text-[#2C2119]">
                          {item.product.name}
                        </h3>
                        <div className="mt-1 flex items-center gap-2 text-sm tabular-nums">
                          <span className="font-semibold text-[#2C2119]">
                            {formatRupiah(item.unitPrice)}
                          </span>
                          {isReseller && (
                            <span className="text-xs text-[#8C7A6B] line-through">
                              {formatRupiah(item.normalPrice)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4 sm:justify-end">
                      {/* Quantity Stepper */}
                      <div className="flex items-center gap-2 rounded-lg border border-[#D8C7AE] bg-white px-2 py-1">
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.product.id, -1)}
                          aria-label="Kurangi jumlah"
                          className="flex h-7 w-7 items-center justify-center rounded-md text-[#2C2119] hover:bg-[#EFE4D0] cursor-pointer"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-7 text-center text-sm font-bold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.product.id, 1)}
                          aria-label="Tambah jumlah"
                          className="flex h-7 w-7 items-center justify-center rounded-md text-[#2C2119] hover:bg-[#EFE4D0] cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="min-w-[110px] text-right">
                        <p className="text-sm font-bold text-[#2C2119] tabular-nums">
                          {formatRupiah(item.lineTotal)}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.product.id, 0, true)}
                        aria-label={`Hapus ${item.product.name}`}
                        className="rounded-lg p-2 text-[#8C7A6B] hover:bg-[#FDF1ED] hover:text-[#9E3B20] transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </section>

              {/* Summary Box */}
              <aside className="lg:col-span-4">
                <div className="rounded-2xl border border-[#E4D6C0] bg-[#FBF7F0] p-6">
                  <h2 className="font-display text-xl font-bold text-[#2C2119]">
                    Ringkasan Belanja
                  </h2>

                  <dl className="mt-5 space-y-3 text-sm">
                    {isReseller && (
                      <>
                        <div className="flex items-center justify-between text-[#6E5C4F]">
                          <dt>Harga Normal ({cartDetails.totalItems} barang)</dt>
                          <dd className="line-through tabular-nums">
                            {formatRupiah(cartDetails.normalSubtotal)}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between font-semibold text-[#5F7250]">
                          <dt>Potongan Reseller (15%)</dt>
                          <dd className="tabular-nums">
                            -{formatRupiah(cartDetails.resellerSavings)}
                          </dd>
                        </div>
                      </>
                    )}

                    <div className="flex items-center justify-between text-[#2C2119]">
                      <dt>Subtotal Produk</dt>
                      <dd className="font-semibold tabular-nums">
                        {formatRupiah(cartDetails.subtotal)}
                      </dd>
                    </div>

                    <div className="flex items-center justify-between text-[#2C2119]">
                      <dt>Ongkos Kirim</dt>
                      <dd className="font-semibold tabular-nums">
                        {cartDetails.shippingCost === 0 ? (
                          <span className="text-[#5F7250]">Gratis (Rp0)</span>
                        ) : (
                          formatRupiah(cartDetails.shippingCost)
                        )}
                      </dd>
                    </div>

                    <div className="border-t border-[#E4D6C0] pt-3 flex items-center justify-between text-base font-bold text-[#2C2119]">
                      <dt>Total Tagihan</dt>
                      <dd className="text-lg text-[#9A5B2E] tabular-nums">
                        {formatRupiah(cartDetails.grandTotal)}
                      </dd>
                    </div>
                  </dl>

                  <button
                    type="button"
                    onClick={() => setPage('checkout')}
                    className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-[#9A5B2E] px-5 py-3.5 text-sm font-semibold text-white hover:bg-[#824B24] transition-colors cursor-pointer"
                  >
                    <span>Lanjut ke Checkout</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </aside>
            </div>
          )}
        </main>
      )}

      {/* ==================================================================== */}
      {/* PAGE 4: CHECKOUT SIMULASI                                            */}
      {/* ==================================================================== */}
      {page === 'checkout' && (
        <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8 sm:py-10">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E4D6C0] pb-6">
            <div>
              <h1 className="font-display text-3xl font-bold text-[#2C2119]">Checkout Pesanan</h1>
              <p className="mt-1 text-sm text-[#6E5C4F]">
                Lengkapi alamat pengiriman dan pilih metode pembayaran yang paling nyaman.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPage('keranjang')}
              className="text-sm font-semibold text-[#9A5B2E] hover:underline cursor-pointer"
            >
              ← Kembali ke Keranjang
            </button>
          </div>

          {cartDetails.items.length === 0 ? (
            <div className="mt-10 rounded-2xl border border-[#E4D6C0] bg-[#FBF7F0] p-10 text-center">
              <p className="text-sm text-[#6E5C4F]">Belum ada produk di keranjang untuk di-checkout.</p>
              <button
                type="button"
                onClick={() => setPage('katalog')}
                className="mt-4 rounded-lg bg-[#9A5B2E] px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
              >
                Buka Katalog
              </button>
            </div>
          ) : (
            <form onSubmit={handlePlaceOrder} className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="space-y-6 lg:col-span-7">
                {coError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-[#C97B63] bg-[#FDF1ED] px-4 py-3 text-sm text-[#8C331A]"
                  >
                    {coError}
                  </div>
                )}

                {/* Shipping Details */}
                <section className="rounded-2xl border border-[#E4D6C0] bg-[#FBF7F0] p-6">
                  <div className="flex items-center gap-2">
                    <Truck className="h-5 w-5 text-[#9A5B2E]" />
                    <h2 className="font-display text-xl font-bold text-[#2C2119]">
                      Informasi Pengiriman
                    </h2>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="co-name"
                        className="block text-sm font-semibold text-[#2C2119]"
                      >
                        Nama Penerima
                      </label>
                      <input
                        id="co-name"
                        type="text"
                        required
                        value={coName}
                        onChange={(e) => setCoName(e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-[#D8C7AE] bg-white px-3.5 py-2.5 text-sm text-[#2C2119] focus:border-[#9A5B2E] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="co-phone"
                        className="block text-sm font-semibold text-[#2C2119]"
                      >
                        Nomor Telepon (Untuk Kurir & VA)
                      </label>
                      <input
                        id="co-phone"
                        type="tel"
                        required
                        value={coPhone}
                        onChange={(e) => setCoPhone(e.target.value)}
                        placeholder="081234567890"
                        className="mt-1.5 w-full rounded-lg border border-[#D8C7AE] bg-white px-3.5 py-2.5 text-sm text-[#2C2119] focus:border-[#9A5B2E] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="mt-4">
                    <label
                      htmlFor="co-address"
                      className="block text-sm font-semibold text-[#2C2119]"
                    >
                      Alamat Lengkap & Kode Pos
                    </label>
                    <textarea
                      id="co-address"
                      rows={3}
                      required
                      value={coAddress}
                      onChange={(e) => setCoAddress(e.target.value)}
                      placeholder="Nama jalan, nomor rumah, kecamatan, kota, kode pos"
                      className="mt-1.5 w-full rounded-lg border border-[#D8C7AE] bg-white px-3.5 py-2.5 text-sm text-[#2C2119] focus:border-[#9A5B2E] focus:outline-none"
                    />
                  </div>

                  <div className="mt-4">
                    <label
                      htmlFor="co-notes"
                      className="block text-sm font-semibold text-[#2C2119]"
                    >
                      Catatan Pesanan (Opsional)
                    </label>
                    <input
                      id="co-notes"
                      type="text"
                      value={coNotes}
                      onChange={(e) => setCoNotes(e.target.value)}
                      placeholder="Contoh: Titip di pos satpam bila rumah kosong"
                      className="mt-1.5 w-full rounded-lg border border-[#D8C7AE] bg-white px-3.5 py-2.5 text-sm text-[#2C2119] focus:border-[#9A5B2E] focus:outline-none"
                    />
                  </div>
                </section>

                {/* Payment Methods */}
                <section className="rounded-2xl border border-[#E4D6C0] bg-[#FBF7F0] p-6">
                  <div className="flex items-center gap-2">
                    <CreditCard className="h-5 w-5 text-[#9A5B2E]" />
                    <h2 className="font-display text-xl font-bold text-[#2C2119]">
                      Metode Pembayaran
                    </h2>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {[
                      {
                        id: 'transfer' as PaymentMethod,
                        title: 'Transfer Bank',
                        desc: 'Rekening resmi PT Defa Rumah Tangga',
                      },
                      {
                        id: 'qris' as PaymentMethod,
                        title: 'QRIS',
                        desc: 'Pindai kode QR contoh dari e-wallet / m-banking',
                      },
                      {
                        id: 'cod' as PaymentMethod,
                        title: 'COD (Bayar di Tempat)',
                        desc: 'Bayar tunai ke kurir saat paket tiba',
                      },
                      {
                        id: 'va' as PaymentMethod,
                        title: 'Virtual Account',
                        desc: 'Nomor VA dibuat otomatis dari no. telepon',
                      },
                    ].map((pm) => {
                      const active = coPayment === pm.id;
                      return (
                        <button
                          key={pm.id}
                          type="button"
                          onClick={() => setCoPayment(pm.id)}
                          className={`rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                            active
                              ? 'border-[#9A5B2E] bg-[#9A5B2E]/10'
                              : 'border-[#D8C7AE] bg-white hover:bg-[#EFE4D0]/40'
                          }`}
                        >
                          <p className="text-sm font-bold text-[#2C2119]">{pm.title}</p>
                          <p className="mt-0.5 text-xs text-[#6E5C4F]">{pm.desc}</p>
                        </button>
                      );
                    })}
                  </div>

                  {/* Dynamic Payment Method Preview */}
                  <div className="mt-5 rounded-xl border border-[#E4D6C0] bg-[#F5ECDD]/70 p-4 text-sm">
                    {(coPayment === 'transfer' || coPayment === 'va') && (
                      <div className="mb-3">
                        <span className="block text-xs font-semibold text-[#5C4B3E]">
                          Pilih Bank Tujuan:
                        </span>
                        <div className="mt-1.5 flex gap-2">
                          {(['BCA', 'Mandiri', 'BNI'] as const).map((b) => (
                            <button
                              key={b}
                              type="button"
                              onClick={() => setCoBank(b)}
                              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                                coBank === b
                                  ? 'bg-[#2C2119] text-white'
                                  : 'bg-white text-[#5C4B3E] border border-[#D8C7AE]'
                              }`}
                            >
                              Bank {b}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {coPayment === 'transfer' && (
                      <div className="space-y-1 text-xs text-[#5C4B3E]">
                        <p>
                          Bank {coBank} · a.n. <strong className="text-[#2C2119]">PT Defa Rumah Tangga</strong>
                        </p>
                        <p className="font-mono text-base font-bold text-[#2C2119] tabular-nums">
                          {coBank === 'BCA'
                            ? '5240 8819 204'
                            : coBank === 'Mandiri'
                              ? '1300 0291 8842 1'
                              : '0821 9940 31'}
                        </p>
                        <p>Setelah pesanan dibuat, klik tombol &quot;Simulasikan pembayaran&quot; di halaman Pesanan.</p>
                      </div>
                    )}

                    {coPayment === 'qris' && (
                      <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start">
                        <QrisSampleCode seedText={currentUser.email} amount={cartDetails.grandTotal} />
                        <div className="space-y-1.5 text-xs text-[#5C4B3E]">
                          <p className="font-semibold text-[#2C2119]">Pratinjau Kode QRIS Defa Shop</p>
                          <p>
                            Mendukung seluruh aplikasi mobile banking dan dompet digital berstandar
                            QRIS Nasional.
                          </p>
                          <p>
                            Setelah membuat pesanan, Anda dapat menekan tombol{' '}
                            <strong>Simulasikan pembayaran</strong> untuk menyelesaikan transaksi.
                          </p>
                        </div>
                      </div>
                    )}

                    {coPayment === 'cod' && (
                      <div className="space-y-1.5 text-xs text-[#5C4B3E]">
                        <p className="font-semibold text-[#2C2119]">
                          Bayar Tunai di Tempat (Cash on Delivery)
                        </p>
                        <p>
                          Siapkan uang pas sebesar{' '}
                          <strong className="text-[#9A5B2E] tabular-nums">
                            {formatRupiah(cartDetails.grandTotal)}
                          </strong>{' '}
                          saat kurir mengantarkan pesanan ke alamat Anda.
                        </p>
                        <p>
                          Gratis ongkir tetap berlaku untuk pesanan minimal{' '}
                          {formatRupiah(FREE_SHIPPING_MIN)}.
                        </p>
                      </div>
                    )}

                    {coPayment === 'va' && (
                      <div className="space-y-1.5 text-xs text-[#5C4B3E]">
                        <p>
                          Nomor Virtual Account Bank <strong>{coBank}</strong> (dibuat otomatis dari
                          no. telepon <strong>{normalizePhoneDigits(coPhone)}</strong>):
                        </p>
                        <p className="font-mono text-base font-bold text-[#2C2119] tabular-nums">
                          {formatVaSpaced(createVirtualAccountFromPhone(coPhone, coBank))}
                        </p>
                        <p>
                          Ubah nomor telepon di atas bila ingin menyesuaikan nomor Virtual Account
                          Anda.
                        </p>
                      </div>
                    )}
                  </div>
                </section>
              </div>

              {/* Right Checkout Summary */}
              <aside className="lg:col-span-5">
                <div className="rounded-2xl border border-[#E4D6C0] bg-[#FBF7F0] p-6">
                  <h2 className="font-display text-xl font-bold text-[#2C2119]">
                    Rincian Pesanan ({cartDetails.totalItems} barang)
                  </h2>

                  <div className="mt-4 max-h-72 space-y-3 overflow-y-auto border-b border-[#E4D6C0] pb-4 pr-1">
                    {cartDetails.items.map((item) => (
                      <div
                        key={item.product.id}
                        className="flex items-center justify-between gap-3 text-sm"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="text-xl shrink-0" aria-hidden="true">
                            {item.product.emoji}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-[#2C2119]">
                              {item.product.name}
                            </p>
                            <p className="text-xs text-[#6E5C4F] tabular-nums">
                              {item.quantity} × {formatRupiah(item.unitPrice)}
                            </p>
                          </div>
                        </div>
                        <span className="font-semibold text-[#2C2119] tabular-nums shrink-0">
                          {formatRupiah(item.lineTotal)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <dl className="mt-4 space-y-2.5 text-sm">
                    {isReseller && (
                      <div className="flex items-center justify-between text-[#5F7250] font-semibold">
                        <dt>Hemat Harga Reseller (15%)</dt>
                        <dd className="tabular-nums">
                          -{formatRupiah(cartDetails.resellerSavings)}
                        </dd>
                      </div>
                    )}
                    <div className="flex items-center justify-between text-[#5C4B3E]">
                      <dt>Subtotal</dt>
                      <dd className="font-semibold text-[#2C2119] tabular-nums">
                        {formatRupiah(cartDetails.subtotal)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between text-[#5C4B3E]">
                      <dt>Ongkos Kirim</dt>
                      <dd className="font-semibold text-[#2C2119] tabular-nums">
                        {cartDetails.shippingCost === 0
                          ? 'Gratis (Rp0)'
                          : formatRupiah(cartDetails.shippingCost)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between border-t border-[#E4D6C0] pt-3 text-base font-bold text-[#2C2119]">
                      <dt>Total Pembayaran</dt>
                      <dd className="text-lg text-[#9A5B2E] tabular-nums">
                        {formatRupiah(cartDetails.grandTotal)}
                      </dd>
                    </div>
                  </dl>

                  <button
                    type="submit"
                    className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-[#9A5B2E] px-5 py-3.5 text-sm font-semibold text-white hover:bg-[#824B24] transition-colors cursor-pointer"
                  >
                    <span>Buat Pesanan Sekarang</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </aside>
            </form>
          )}
        </main>
      )}

      {/* ==================================================================== */}
      {/* PAGE 5: PESANAN                                                      */}
      {/* ==================================================================== */}
      {page === 'pesanan' && (
        <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8 sm:py-10">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E4D6C0] pb-6">
            <div>
              <h1 className="font-display text-3xl font-bold text-[#2C2119]">Riwayat Pesanan</h1>
              <p className="mt-1 text-sm text-[#6E5C4F]">
                Pantau rincian pembayaran dan gunakan tombol simulasi untuk mengubah status pesanan.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPage('katalog')}
              className="rounded-lg bg-[#9A5B2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#824B24] transition-colors whitespace-nowrap cursor-pointer sm:text-sm"
            >
              Belanja Lagi
            </button>
          </div>

          {userOrders.length === 0 ? (
            <div className="mt-10 rounded-2xl border border-[#E4D6C0] bg-[#FBF7F0] p-12 text-center">
              <Package className="mx-auto h-10 w-10 text-[#9A5B2E]" />
              <h2 className="mt-3 font-display text-2xl font-bold text-[#2C2119]">
                Belum ada pesanan tercatat
              </h2>
              <p className="mt-1 text-sm text-[#6E5C4F]">
                Pesanan yang Anda buat melalui halaman Checkout akan muncul di sini.
              </p>
            </div>
          ) : (
            <div className="mt-8 space-y-6">
              {userOrders.map((ord) => {
                const isUnpaid = ord.status === 'menunggu_pembayaran';
                const isHighlighted = highlightedOrderId === ord.id;
                const paymentLabel =
                  ord.paymentMethod === 'transfer'
                    ? `Transfer Bank ${ord.bankChoice || 'BCA'}`
                    : ord.paymentMethod === 'qris'
                      ? 'QRIS Nasional'
                      : ord.paymentMethod === 'cod'
                        ? 'COD (Bayar di Tempat)'
                        : `Virtual Account ${ord.bankChoice || 'BCA'}`;

                const statusText =
                  ord.status === 'menunggu_pembayaran'
                    ? ord.paymentMethod === 'cod'
                      ? 'Menunggu Pembayaran COD'
                      : 'Menunggu Pembayaran'
                    : ord.status === 'dibayar'
                      ? 'Sudah Dibayar · Sedang Diproses'
                      : 'Pesanan Selesai';

                return (
                  <article
                    key={ord.id}
                    className={`rounded-2xl border bg-[#FBF7F0] p-6 ${
                      isHighlighted ? 'border-[#9A5B2E]' : 'border-[#E4D6C0]'
                    }`}
                  >
                    {/* Order Header Metadata (Zero-pill clean unboxed typography) */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4D6C0] pb-4">
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        <span className="font-display text-lg font-bold text-[#2C2119] tabular-nums">
                          #{ord.id}
                        </span>
                        <span aria-hidden="true" className="text-[#8C7A6B]">
                          ·
                        </span>
                        <span className="text-[#6E5C4F]">{formatDateId(ord.createdAt)}</span>
                        <span aria-hidden="true" className="text-[#8C7A6B]">
                          ·
                        </span>
                        <span className="font-medium text-[#2C2119]">{paymentLabel}</span>
                      </div>

                      <div className="text-sm font-bold">
                        {isUnpaid ? (
                          <span className="text-[#9A5B2E]">Status: {statusText}</span>
                        ) : (
                          <span className="text-[#5F7250]">✓ {statusText}</span>
                        )}
                      </div>
                    </div>

                    {/* Order Content Grid */}
                    <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
                      {/* Items & Recipient */}
                      <div className="space-y-4 lg:col-span-7">
                        <div className="space-y-2.5">
                          {ord.items.map((it) => (
                            <div
                              key={it.productId}
                              className="flex items-center justify-between gap-3 text-sm"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <span
                                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#EFE4D0] text-xl"
                                  aria-hidden="true"
                                >
                                  {it.emoji}
                                </span>
                                <div className="min-w-0">
                                  <p className="truncate font-semibold text-[#2C2119]">{it.name}</p>
                                  <p className="text-xs text-[#6E5C4F] tabular-nums">
                                    {it.subcategory} · {it.quantity} × {formatRupiah(it.unitPrice)}
                                  </p>
                                </div>
                              </div>
                              <span className="font-semibold text-[#2C2119] tabular-nums shrink-0">
                                {formatRupiah(it.unitPrice * it.quantity)}
                              </span>
                            </div>
                          ))}
                        </div>

                        <div className="rounded-xl bg-[#F5ECDD]/70 p-4 text-xs text-[#5C4B3E] space-y-1">
                          <p>
                            <strong className="text-[#2C2119]">Penerima:</strong> {ord.recipientName}{' '}
                            ({ord.phone})
                          </p>
                          <p>
                            <strong className="text-[#2C2119]">Alamat:</strong> {ord.address}
                          </p>
                          {ord.notes && (
                            <p>
                              <strong className="text-[#2C2119]">Catatan:</strong> {ord.notes}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Payment Instructions & Simulasikan Pembayaran Button */}
                      <div className="flex flex-col justify-between rounded-xl border border-[#E4D6C0] bg-white p-5 lg:col-span-5">
                        <div>
                          <h3 className="font-display text-base font-bold text-[#2C2119]">
                            Rincian Pembayaran
                          </h3>

                          <dl className="mt-3 space-y-1.5 text-xs text-[#5C4B3E]">
                            {ord.resellerSavings > 0 && (
                              <div className="flex justify-between font-semibold text-[#5F7250]">
                                <dt>Hemat Reseller (15%)</dt>
                                <dd className="tabular-nums">
                                  -{formatRupiah(ord.resellerSavings)}
                                </dd>
                              </div>
                            )}
                            <div className="flex justify-between">
                              <dt>Subtotal Produk</dt>
                              <dd className="tabular-nums">{formatRupiah(ord.subtotal)}</dd>
                            </div>
                            <div className="flex justify-between">
                              <dt>Ongkos Kirim</dt>
                              <dd className="tabular-nums">
                                {ord.shippingCost === 0
                                  ? 'Gratis (Rp0)'
                                  : formatRupiah(ord.shippingCost)}
                              </dd>
                            </div>
                            <div className="flex justify-between border-t border-[#EFE5D5] pt-2 text-sm font-bold text-[#2C2119]">
                              <dt>Total Tagihan</dt>
                              <dd className="text-[#9A5B2E] tabular-nums">
                                {formatRupiah(ord.total)}
                              </dd>
                            </div>
                          </dl>

                          {/* Specific Payment Instrument Display */}
                          <div className="mt-4 border-t border-[#EFE5D5] pt-3 text-xs text-[#5C4B3E]">
                            {ord.paymentMethod === 'va' && ord.vaNumber && (
                              <div>
                                <p className="text-[#6E5C4F]">
                                  Nomor VA {ord.bankChoice || 'BCA'} (dari telepon {ord.phone}):
                                </p>
                                <div className="mt-1 flex items-center justify-between gap-2 rounded-lg bg-[#F5ECDD] px-3 py-2">
                                  <span className="font-mono text-sm font-bold text-[#2C2119] tabular-nums">
                                    {formatVaSpaced(ord.vaNumber)}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleCopyText(`va-${ord.id}`, ord.vaNumber!, 'Nomor VA')
                                    }
                                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#9A5B2E] hover:underline cursor-pointer"
                                  >
                                    {copiedKey === `va-${ord.id}` ? (
                                      <Check className="h-3.5 w-3.5" />
                                    ) : (
                                      <Copy className="h-3.5 w-3.5" />
                                    )}
                                    <span>Salin</span>
                                  </button>
                                </div>
                              </div>
                            )}

                            {ord.paymentMethod === 'transfer' && (
                              <div>
                                <p className="text-[#6E5C4F]">
                                  Transfer Bank {ord.bankChoice || 'BCA'} a.n. PT Defa Rumah Tangga:
                                </p>
                                <p className="mt-1 font-mono text-sm font-bold text-[#2C2119] tabular-nums">
                                  {ord.bankChoice === 'Mandiri'
                                    ? '1300 0291 8842 1'
                                    : ord.bankChoice === 'BNI'
                                      ? '0821 9940 31'
                                      : '5240 8819 204'}
                                </p>
                              </div>
                            )}

                            {ord.paymentMethod === 'qris' && isUnpaid && (
                              <div className="mt-2 flex justify-center">
                                <QrisSampleCode seedText={ord.id} amount={ord.total} />
                              </div>
                            )}

                            {ord.paymentMethod === 'cod' && (
                              <p>
                                Pembayaran tunai kepada kurir saat paket tiba di alamat tujuan.
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Simulasikan Pembayaran Action */}
                        <div className="mt-4 pt-2">
                          {isUnpaid ? (
                            <button
                              type="button"
                              onClick={() => handleSimulatePayment(ord.id)}
                              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#5F7250] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#4D5E40] transition-colors cursor-pointer"
                            >
                              <Check className="h-4 w-4" />
                              <span>Simulasikan pembayaran</span>
                            </button>
                          ) : ord.status === 'dibayar' ? (
                            <div className="space-y-2">
                              <p className="text-xs text-[#5F7250] font-semibold">
                                Lunas pada {ord.paidAt ? formatDateId(ord.paidAt) : 'hari ini'}
                              </p>
                              <button
                                type="button"
                                onClick={() => handleSimulatePayment(ord.id)}
                                className="w-full rounded-lg border border-[#5F7250] px-4 py-2 text-xs font-semibold text-[#47573B] hover:bg-[#5F7250] hover:text-white transition-colors cursor-pointer"
                              >
                                Konfirmasi Pesanan Diterima (Selesai)
                              </button>
                            </div>
                          ) : (
                            <p className="text-xs font-semibold text-[#5F7250]">
                              Transaksi selesai · Terima kasih telah berbelanja di Defa Shop
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </main>
      )}

      {/* ==================================================================== */}
      {/* PAGE 6: HALAMAN KHUSUS RESELLER                                      */}
      {/* ==================================================================== */}
      {page === 'reseller' && isReseller && (
        <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8 sm:py-10 space-y-10">
          {/* Header & Reseller Code */}
          <section className="flex flex-col justify-between gap-6 rounded-2xl border border-[#E4D6C0] bg-[#FBF7F0] p-6 sm:flex-row sm:items-center sm:p-8">
            <div>
              <p className="text-sm font-semibold text-[#5F7250]">Dashboard Kemitraan Reseller</p>
              <h1 className="mt-1 font-display text-3xl font-bold text-[#2C2119]">
                Halo Mitra, {currentUser.name}
              </h1>
              <p className="mt-1 max-w-xl text-sm text-[#6E5C4F]">
                Seluruh produk di Defa Shop otomatis mendapatkan potongan harga Reseller sebesar 15%
                tanpa minimum pembelian.
              </p>
            </div>

            <div className="rounded-xl border border-[#D8C7AE] bg-[#EFE4D0]/75 p-4 sm:min-w-[250px]">
              <p className="text-xs text-[#6E5C4F]">Kode Reseller Resmi Anda</p>
              <div className="mt-1 flex items-center justify-between gap-3">
                <span className="font-mono text-lg font-bold text-[#2C2119] tabular-nums">
                  {currentUser.resellerCode || 'DEFA-RES-8821'}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    handleCopyText(
                      'res-code',
                      currentUser.resellerCode || 'DEFA-RES-8821',
                      'Kode Reseller'
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-[#5F7250] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#4D5E40] transition-colors whitespace-nowrap cursor-pointer"
                >
                  {copiedKey === 'res-code' ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>Salin Kode</span>
                </button>
              </div>
            </div>
          </section>

          {/* 4 Metric Cards */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-[#E4D6C0] bg-[#FBF7F0] p-5">
              <p className="text-xs text-[#6E5C4F]">Jumlah Pesanan</p>
              <p className="mt-2 font-display text-3xl font-bold text-[#2C2119] tabular-nums">
                {resellerMetrics.orderCount}
              </p>
              <p className="mt-1 text-xs text-[#6E5C4F] tabular-nums">
                {resellerMetrics.paidCount} pesanan telah dibayar
              </p>
            </div>

            <div className="rounded-xl border border-[#E4D6C0] bg-[#FBF7F0] p-5">
              <p className="text-xs text-[#6E5C4F]">Total Belanja Reseller</p>
              <p className="mt-2 font-display text-2xl font-bold text-[#2C2119] tabular-nums">
                {formatRupiah(resellerMetrics.totalSpend)}
              </p>
              <p className="mt-1 text-xs text-[#6E5C4F]">Akumulasi seluruh transaksi</p>
            </div>

            <div className="rounded-xl border border-[#E4D6C0] bg-[#FBF7F0] p-5">
              <p className="text-xs text-[#6E5C4F]">Total Hemat (Margin 15%)</p>
              <p className="mt-2 font-display text-2xl font-bold text-[#5F7250] tabular-nums">
                {formatRupiah(resellerMetrics.totalSavings)}
              </p>
              <p className="mt-1 text-xs text-[#5F7250]">Selisih dari harga pelanggan</p>
            </div>

            <div className="rounded-xl border border-[#E4D6C0] bg-[#FBF7F0] p-5">
              <p className="text-xs text-[#6E5C4F]">Potongan Aktif</p>
              <p className="mt-2 font-display text-3xl font-bold text-[#9A5B2E] tabular-nums">
                15%
              </p>
              <p className="mt-1 text-xs text-[#6E5C4F]">Berlaku di seluruh 46 subkategori</p>
            </div>
          </section>

          {/* Daftar Harga Reseller Table */}
          <section className="rounded-2xl border border-[#E4D6C0] bg-[#FBF7F0] p-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#2C2119]">
                  Daftar Harga Reseller Lengkap
                </h2>
                <p className="mt-1 text-sm text-[#6E5C4F]">
                  Perbandingan harga eceran normal dengan modal Reseller (-15%) untuk 46 produk.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8C7A6B]" />
                  <input
                    type="search"
                    value={resellerSearch}
                    onChange={(e) => setResellerSearch(e.target.value)}
                    placeholder="Cari nama barang..."
                    aria-label="Cari di daftar harga reseller"
                    className="rounded-lg border border-[#D8C7AE] bg-white py-2 pr-3 pl-9 text-sm text-[#2C2119] focus:border-[#5F7250] focus:outline-none"
                  />
                </div>

                <select
                  value={resellerCatFilter}
                  onChange={(e) => setResellerCatFilter(e.target.value)}
                  aria-label="Filter kategori daftar harga"
                  className="rounded-lg border border-[#D8C7AE] bg-white px-3 py-2 text-sm text-[#2C2119] focus:border-[#5F7250] focus:outline-none"
                >
                  <option value="Semua">Semua Kategori ({PRODUCTS.length})</option>
                  {CATEGORIES.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name} ({c.subcategories.length})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-6 overflow-x-auto">
              <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E4D6C0] text-xs font-bold text-[#6E5C4F]">
                    <th className="py-3 pr-4">Produk</th>
                    <th className="py-3 pr-4">Kategori · Subkategori</th>
                    <th className="py-3 pr-4 text-right">Harga Pelanggan</th>
                    <th className="py-3 pr-4 text-right">Harga Reseller (-15%)</th>
                    <th className="py-3 pr-4 text-right">Potensi Margin</th>
                    <th className="py-3 text-right">Aksi Cepat</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECE0CE]">
                  {filteredResellerPriceList.map((p) => {
                    const resPrice = getEffectivePrice(p.price, 'reseller');
                    const margin = p.price - resPrice;
                    return (
                      <tr key={p.id} className="hover:bg-[#EFE4D0]/40">
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-2.5">
                            <span className="text-xl" aria-hidden="true">
                              {p.emoji}
                            </span>
                            <span className="font-semibold text-[#2C2119]">{p.name}</span>
                          </div>
                        </td>
                        <td className="py-3 pr-4 text-xs text-[#6E5C4F]">
                          {p.category} · {p.subcategory}
                        </td>
                        <td className="py-3 pr-4 text-right text-[#6E5C4F] tabular-nums">
                          {formatRupiah(p.price)}
                        </td>
                        <td className="py-3 pr-4 text-right font-bold text-[#5F7250] tabular-nums">
                          {formatRupiah(resPrice)}
                        </td>
                        <td className="py-3 pr-4 text-right font-semibold text-[#9A5B2E] tabular-nums">
                          {formatRupiah(margin)}
                        </td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleAddToCart(p, 1)}
                            className="rounded-lg bg-[#9A5B2E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#824B24] transition-colors whitespace-nowrap cursor-pointer"
                          >
                            + Keranjang
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      )}

      {/* ==================================================================== */}
      {/* PRODUCT DETAIL MODAL                                                 */}
      {/* ==================================================================== */}
      {selectedProductModal && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#2C2119]/50 p-4 backdrop-blur-xs"
          onClick={() => setSelectedProductModal(null)}
        >
          <div
            className="relative w-full max-w-lg rounded-2xl border border-[#E4D6C0] bg-[#FBF7F0] p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedProductModal(null)}
              aria-label="Tutup detail produk"
              className="absolute top-4 right-4 rounded-lg p-2 text-[#6E5C4F] hover:bg-[#EFE4D0] hover:text-[#2C2119] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex aspect-16/9 w-full items-center justify-center rounded-xl bg-[#EFE4D0] text-7xl">
              <span role="img" aria-label={selectedProductModal.subcategory}>
                {selectedProductModal.emoji}
              </span>
            </div>

            <p className="mt-4 text-xs text-[#6E5C4F]">
              {selectedProductModal.category} ·{' '}
              <span className="font-semibold text-[#5F7250]">
                {selectedProductModal.subcategory}
              </span>
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-[#2C2119]">
              {selectedProductModal.name}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#5C4B3E]">
              {selectedProductModal.description}
            </p>
            <p className="mt-2 text-xs text-[#6E5C4F]">
              <strong className="text-[#2C2119]">Material:</strong> {selectedProductModal.material}
            </p>

            <div className="mt-5 flex items-center justify-between border-t border-[#E4D6C0] pt-4">
              <div>
                {isReseller ? (
                  <>
                    <p className="text-xs text-[#8C7A6B] line-through tabular-nums">
                      Harga Normal {formatRupiah(selectedProductModal.price)}
                    </p>
                    <p className="text-xl font-bold text-[#5F7250] tabular-nums">
                      {formatRupiah(getEffectivePrice(selectedProductModal.price, 'reseller'))}
                    </p>
                  </>
                ) : (
                  <p className="text-xl font-bold text-[#9A5B2E] tabular-nums">
                    {formatRupiah(selectedProductModal.price)}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  handleAddToCart(selectedProductModal, 1);
                  setSelectedProductModal(null);
                }}
                className="inline-flex items-center gap-2 rounded-lg bg-[#9A5B2E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#824B24] transition-colors cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Tambah ke Keranjang</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quiet Editorial Footer */}
      <footer className="mt-12 border-t border-[#E4D6C0] bg-[#EFE4D0]/50 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 text-xs text-[#6E5C4F] sm:flex-row">
          <p className="font-display text-sm font-bold text-[#2C2119]">Defa Shop</p>
          <p>
            Perlengkapan Rumah Tangga Hangat · Gratis Ongkir Mulai {formatRupiah(FREE_SHIPPING_MIN)}
          </p>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setPage('beranda')}
              className="hover:text-[#2C2119] cursor-pointer"
            >
              Beranda
            </button>
            <button
              type="button"
              onClick={() => setPage('katalog')}
              className="hover:text-[#2C2119] cursor-pointer"
            >
              Katalog
            </button>
            <button
              type="button"
              onClick={() => setPage('pesanan')}
              className="hover:text-[#2C2119] cursor-pointer"
            >
              Pesanan
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
