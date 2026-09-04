import { DiscountType, Gender, EmployeeRole, OrderStatus, PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

function slugify(input: string): string {
  const withoutDiacritics = input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\u0111/g, 'd')
    .replace(/\u0110/g, 'D');

  return withoutDiacritics
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function finalPrice(price: number, discountPercent: number): number {
  return Math.max(0, price - Math.round((price * discountPercent) / 100));
}

function img(keyword: string, lock: number): string {
  return `https://loremflickr.com/640/480/${keyword}?lock=${lock}`;
}

function daysAgo(n: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(10, 0, 0, 0);
  return d;
}

function orderCode(date: Date, seq: number): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `DH-${y}${m}${d}-${String(seq).padStart(3, '0')}`;
}

async function upsertCategory(name: string, parentId: string | null, image?: string) {
  const slug = slugify(name);
  return prisma.category.upsert({
    where: { slug },
    update: { name, parentId, image },
    create: { name, slug, parentId, image },
  });
}

interface ProductSeed {
  name: string;
  categorySlug: string;
  price: number;
  discountPercent: number;
  unit: string;
  stock: number;
  lowStockThreshold: number;
  keyword: string;
  description: string;
  images?: [string, string];
}

async function main() {
  console.log('Seeding categories...');

  const tom = await upsertCategory('Tom', null, img('shrimp', 901));
  const tomSu = await upsertCategory('Tom su', tom.id, img('shrimp', 902));
  const tomThe = await upsertCategory('Tom the', tom.id, img('shrimp', 903));
  const tomHum = await upsertCategory('Tom hum', tom.id, img('lobster', 904));

  const cuaGhe = await upsertCategory('Cua - Ghe', null, img('crab', 905));
  const cuaBien = await upsertCategory('Cua bien', cuaGhe.id, img('crab', 906));
  const ghe = await upsertCategory('Ghe', cuaGhe.id, img('crab', 907));

  const caBien = await upsertCategory('Ca bien', null, img('fish', 908));
  const caHoi = await upsertCategory('Ca hoi', caBien.id, img('salmon', 909));
  const caThu = await upsertCategory('Ca thu', caBien.id, img('mackerel', 910));
  const caBasa = await upsertCategory('Ca basa', caBien.id, img('fish', 911));

  const mucBachTuoc = await upsertCategory('Muc - Bach tuoc', null, img('squid', 912));
  const mucTuoi = await upsertCategory('Muc tuoi', mucBachTuoc.id, img('squid', 913));
  const bachTuoc = await upsertCategory('Bach tuoc', mucBachTuoc.id, img('octopus', 914));

  const ngheuSoOc = await upsertCategory('Ngheu - So - Oc', null, img('seashell', 915));
  const ngheu = await upsertCategory('Ngheu', ngheuSoOc.id, img('clams', 916));
  const soDiep = await upsertCategory('So diep', ngheuSoOc.id, img('scallop', 917));
  const ocHuong = await upsertCategory('Oc huong', ngheuSoOc.id, img('seashell', 918));

  const haiSanKho = await upsertCategory('Hai san kho', null, img('driedfish', 919));
  const caKho = await upsertCategory('Ca kho', haiSanKho.id, img('driedfish', 920));
  const mucKho = await upsertCategory('Muc kho', haiSanKho.id, img('driedsquid', 921));
  const tomKho = await upsertCategory('Tom kho', haiSanKho.id, img('driedshrimp', 922));

  const categoryBySlug: Record<string, string> = {
    'tom-su': tomSu.id,
    'tom-the': tomThe.id,
    'tom-hum': tomHum.id,
    'cua-bien': cuaBien.id,
    ghe: ghe.id,
    'ca-hoi': caHoi.id,
    'ca-thu': caThu.id,
    'ca-basa': caBasa.id,
    'muc-tuoi': mucTuoi.id,
    'bach-tuoc': bachTuoc.id,
    ngheu: ngheu.id,
    'so-diep': soDiep.id,
    'oc-huong': ocHuong.id,
    'ca-kho': caKho.id,
    'muc-kho': mucKho.id,
    'tom-kho': tomKho.id,
  };

  console.log('Seeding products...');

  const productSeeds: ProductSeed[] = [
    { name: 'Tom su song', categorySlug: 'tom-su', price: 320000, discountPercent: 0, unit: 'kg', stock: 40, lowStockThreshold: 10, keyword: 'shrimp', description: 'Tom su song tuoi, size lon, danh bat tu nhien.' },
    { name: 'Tom the tuoi', categorySlug: 'tom-the', price: 220000, discountPercent: 10, unit: 'kg', stock: 55, lowStockThreshold: 10, keyword: 'shrimp', description: 'Tom the tuoi ngon, thit chac, gia tot moi ngay.' },
    { name: 'Tom hum baby', categorySlug: 'tom-hum', price: 890000, discountPercent: 5, unit: 'kg', stock: 4, lowStockThreshold: 5, keyword: 'lobster', description: 'Tom hum baby size nho, thit ngot, phu hop hap bia.' },
    { name: 'Tom hum Alaska', categorySlug: 'tom-hum', price: 1650000, discountPercent: 0, unit: 'kg', stock: 2, lowStockThreshold: 3, keyword: 'lobster', description: 'Tom hum Alaska nhap khau, thit day, vi ngot dam.' },
    { name: 'Cua bien thit', categorySlug: 'cua-bien', price: 450000, discountPercent: 0, unit: 'kg', stock: 25, lowStockThreshold: 8, keyword: 'crab', description: 'Cua bien chac thit, phu hop hap hoac rang me.' },
    { name: 'Cua gach son', categorySlug: 'cua-bien', price: 650000, discountPercent: 8, unit: 'kg', stock: 12, lowStockThreshold: 8, keyword: 'crab', description: 'Cua gach son nhieu gach, beo ngay, hang tuyen chon.' },
    { name: 'Ghe xanh', categorySlug: 'ghe', price: 280000, discountPercent: 0, unit: 'kg', stock: 30, lowStockThreshold: 10, keyword: 'crab', description: 'Ghe xanh tuoi song, thit ngot, vo mong de che bien.' },
    { name: 'Ca hoi Nauy fillet', categorySlug: 'ca-hoi', price: 380000, discountPercent: 15, unit: 'kg', stock: 20, lowStockThreshold: 6, keyword: 'salmon', description: 'Ca hoi Nauy fillet nhap khau, giau omega-3.' },
    { name: 'Ca hoi nguyen con', categorySlug: 'ca-hoi', price: 320000, discountPercent: 0, unit: 'kg', stock: 15, lowStockThreshold: 5, keyword: 'salmon', description: 'Ca hoi nguyen con tuoi, phu hop nau chao hoac nuong.' },
    { name: 'Ca thu cat khuc', categorySlug: 'ca-thu', price: 210000, discountPercent: 0, unit: 'kg', stock: 35, lowStockThreshold: 10, keyword: 'mackerel', description: 'Ca thu cat khuc san, tien loi che bien nhanh.' },
    { name: 'Ca basa fillet', categorySlug: 'ca-basa', price: 95000, discountPercent: 0, unit: 'kg', stock: 60, lowStockThreshold: 15, keyword: 'fish', description: 'Ca basa fillet khong xuong, gia binh dan cho bua com hang ngay.' },
    { name: 'Muc ong tuoi', categorySlug: 'muc-tuoi', price: 210000, discountPercent: 0, unit: 'kg', stock: 28, lowStockThreshold: 10, keyword: 'squid', description: 'Muc ong tuoi song, than day, thich hop hap hoac nuong.' },
    { name: 'Muc la tuoi', categorySlug: 'muc-tuoi', price: 260000, discountPercent: 10, unit: 'kg', stock: 18, lowStockThreshold: 8, keyword: 'squid', description: 'Muc la tuoi, thit gion ngot, ban chay tai cua hang.' },
    { name: 'Bach tuoc tuoi', categorySlug: 'bach-tuoc', price: 240000, discountPercent: 0, unit: 'kg', stock: 22, lowStockThreshold: 8, keyword: 'octopus', description: 'Bach tuoc tuoi song, thich hop nuong sa te hoac xao.' },
    { name: 'Ngheu trang', categorySlug: 'ngheu', price: 55000, discountPercent: 0, unit: 'kg', stock: 80, lowStockThreshold: 20, keyword: 'clams', description: 'Ngheu trang tuoi, ngot nuoc, gia re phu hop hap sa.' },
    { name: 'So diep tuoi', categorySlug: 'so-diep', price: 320000, discountPercent: 5, unit: 'kg', stock: 14, lowStockThreshold: 6, keyword: 'scallop', description: 'So diep tuoi size lon, thit ngot beo, hop nuong mo hanh.' },
    { name: 'Oc huong song', categorySlug: 'oc-huong', price: 340000, discountPercent: 0, unit: 'kg', stock: 26, lowStockThreshold: 8, keyword: 'seashell', description: 'Oc huong song tu nhien, thit gion, thom dac trung.' },
    { name: 'Ca kho loc xuong', categorySlug: 'ca-kho', price: 180000, discountPercent: 0, unit: 'hop', stock: 40, lowStockThreshold: 10, keyword: 'driedfish', description: 'Ca kho loc xuong tien loi, an lien hoac kho lai.' },
    { name: 'Muc kho loai 1', categorySlug: 'muc-kho', price: 550000, discountPercent: 12, unit: 'kg', stock: 10, lowStockThreshold: 5, keyword: 'driedsquid', description: 'Muc kho loai 1, con to, phoi nang tu nhien.' },
    { name: 'Tom kho loai 1', categorySlug: 'tom-kho', price: 480000, discountPercent: 0, unit: 'kg', stock: 16, lowStockThreshold: 6, keyword: 'driedshrimp', description: 'Tom kho loai 1, mau do dep, vi ngot dam da.' },
    { name: 'Tom su lot vo (dong lanh)', categorySlug: 'tom-su', price: 350000, discountPercent: 0, unit: 'kg', stock: 30, lowStockThreshold: 10, keyword: 'shrimp', description: 'Tom su lot vo dong lanh, tien loi che bien nhanh.' },
    { name: 'Ghe tach thit hop', categorySlug: 'ghe', price: 420000, discountPercent: 20, unit: 'hop', stock: 12, lowStockThreshold: 5, keyword: 'crabmeat', description: 'Ghe tach thit dong hop, tien loi cho mon sup hay salad.' },
    { name: 'Combo hai san tuoi 2kg', categorySlug: 'tom-su', price: 890000, discountPercent: 15, unit: 'phan', stock: 9, lowStockThreshold: 5, keyword: 'seafood', description: 'Combo hai san tuoi 2kg gom tom, muc, nghieu - tiet kiem cho gia dinh.' },
    { name: 'Muc mai kho', categorySlug: 'muc-kho', price: 620000, discountPercent: 0, unit: 'kg', stock: 2, lowStockThreshold: 5, keyword: 'driedsquid', description: 'Muc mai kho loai dac biet, thit day, nuong thom lung.' },
  ];

  // Extra products - one new item per leaf category, with real (hand-verified) photo URLs
  // sourced from Wikimedia Commons instead of the loremflickr placeholder helper.
  const extraProductSeeds: ProductSeed[] = [
    { name: 'Tom su size 20-30 con/kg', categorySlug: 'tom-su', price: 300000, discountPercent: 5, unit: 'kg', stock: 35, lowStockThreshold: 10, keyword: 'shrimp', description: 'Tom su tuoi song size 20-30 con moi kg, vo cung chac thit.', images: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/9/98/Penaeus_monodon.jpg/960px-Penaeus_monodon.jpg',
      'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2e/CSIRO_ScienceImage_2992_The_Giant_Tiger_Prawn.jpg/960px-CSIRO_ScienceImage_2992_The_Giant_Tiger_Prawn.jpg',
    ] },
    { name: 'Tom the size 30-40 con/kg', categorySlug: 'tom-the', price: 195000, discountPercent: 0, unit: 'kg', stock: 45, lowStockThreshold: 12, keyword: 'shrimp', description: 'Tom the tuoi size 30-40 con moi kg, thich hop rang muoi hoac hap.', images: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6e/White_prawn_%28Litopenaeus_vannamei%29.jpg/960px-White_prawn_%28Litopenaeus_vannamei%29.jpg',
      'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d2/Shrimps_in_supermarket.jpg/960px-Shrimps_in_supermarket.jpg',
    ] },
    { name: 'Tom hum xanh Uc', categorySlug: 'tom-hum', price: 1450000, discountPercent: 10, unit: 'kg', stock: 3, lowStockThreshold: 3, keyword: 'lobster', description: 'Tom hum xanh Uc nhap khau, thit ngot chac, size lon.', images: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/2/21/Live_lobster_173.jpg/960px-Live_lobster_173.jpg',
      'https://upload.wikimedia.org/wikipedia/commons/thumb/7/71/Homards.jpg/960px-Homards.jpg',
    ] },
    { name: 'Cua thit loai 1', categorySlug: 'cua-bien', price: 480000, discountPercent: 0, unit: 'kg', stock: 18, lowStockThreshold: 6, keyword: 'crab', description: 'Cua bien loai 1 chac thit, con song khoe manh.', images: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/6/69/Scylla_serrata.jpg/960px-Scylla_serrata.jpg',
      'https://upload.wikimedia.org/wikipedia/commons/thumb/9/95/Live_Mud_Crabs.jpg/960px-Live_Mud_Crabs.jpg',
    ] },
    { name: 'Ghe gach', categorySlug: 'ghe', price: 310000, discountPercent: 5, unit: 'kg', stock: 20, lowStockThreshold: 8, keyword: 'crab', description: 'Ghe gach beo, nhieu gach son, thich hop nau lau hoac hap.', images: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3f/Blue_swimmer_crab_%28Portunus_pelagicus%29_%2832853604361%29.jpg/960px-Blue_swimmer_crab_%28Portunus_pelagicus%29_%2832853604361%29.jpg',
      'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6f/Blue_Swimmer_Crab_NSW.jpg/960px-Blue_Swimmer_Crab_NSW.jpg',
    ] },
    { name: 'Ca hoi cat khuc', categorySlug: 'ca-hoi', price: 350000, discountPercent: 10, unit: 'kg', stock: 22, lowStockThreshold: 6, keyword: 'salmon', description: 'Ca hoi cat khuc san, tien loi nau sup hoac ap chao.', images: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/2/20/Atlantic_Salmon.jpg/960px-Atlantic_Salmon.jpg',
      'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c4/Laksefilet.jpg/960px-Laksefilet.jpg',
    ] },
    { name: 'Ca thu nguyen con', categorySlug: 'ca-thu', price: 195000, discountPercent: 0, unit: 'kg', stock: 30, lowStockThreshold: 10, keyword: 'mackerel', description: 'Ca thu nguyen con tuoi, thit chac, giau dinh duong.', images: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c3/Scomber_scombrus.jpg/960px-Scomber_scombrus.jpg',
      'https://upload.wikimedia.org/wikipedia/commons/thumb/c/ca/Scomber_%2815644527732%29.jpg/960px-Scomber_%2815644527732%29.jpg',
    ] },
    { name: 'Ca basa nguyen con', categorySlug: 'ca-basa', price: 75000, discountPercent: 0, unit: 'kg', stock: 50, lowStockThreshold: 15, keyword: 'fish', description: 'Ca basa nguyen con tuoi, gia binh dan, de che bien.', images: [
      'https://upload.wikimedia.org/wikipedia/commons/6/68/Pangasius.jpg',
      'https://upload.wikimedia.org/wikipedia/commons/thumb/2/29/Pangasius_Filet.jpg/960px-Pangasius_Filet.jpg',
    ] },
    { name: 'Muc nang tuoi', categorySlug: 'muc-tuoi', price: 230000, discountPercent: 8, unit: 'kg', stock: 20, lowStockThreshold: 8, keyword: 'squid', description: 'Muc nang tuoi song, than day, hop xao hoac hap gung.', images: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/4/43/Frozen_fresh_squid.jpg/960px-Frozen_fresh_squid.jpg',
      'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ee/Girl_with_squids_in_Nosy_Komba.jpg/960px-Girl_with_squids_in_Nosy_Komba.jpg',
    ] },
    { name: 'Bach tuoc baby', categorySlug: 'bach-tuoc', price: 260000, discountPercent: 0, unit: 'kg', stock: 15, lowStockThreshold: 6, keyword: 'octopus', description: 'Bach tuoc baby tuoi song, thit gion ngot, hop nuong sa te.', images: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/0/09/Octopuses_in_Tsukiji.JPG/960px-Octopuses_in_Tsukiji.JPG',
      'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0e/Octopus_at_the_Rialto_fish_market_%286295246264%29.jpg/960px-Octopus_at_the_Rialto_fish_market_%286295246264%29.jpg',
    ] },
    { name: 'Ngheu lua tuoi', categorySlug: 'ngheu', price: 60000, discountPercent: 0, unit: 'kg', stock: 70, lowStockThreshold: 20, keyword: 'clams', description: 'Ngheu lua tuoi song, ngot nuoc, phu hop nau canh chua.', images: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/2/21/Meretrix_lyrata_01.jpg/960px-Meretrix_lyrata_01.jpg',
      'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ef/Meretrix_lyrata_Saigon.JPG/960px-Meretrix_lyrata_Saigon.JPG',
    ] },
    { name: 'So diep vo tuoi', categorySlug: 'so-diep', price: 300000, discountPercent: 0, unit: 'kg', stock: 16, lowStockThreshold: 6, keyword: 'scallop', description: 'So diep vo tuoi size trung, thit ngot, hop nuong pho mai.', images: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e0/Cooking_a_scallop_-_Flickr_-_odako1.jpg/960px-Cooking_a_scallop_-_Flickr_-_odako1.jpg',
      'https://upload.wikimedia.org/wikipedia/commons/thumb/8/80/Scallops_for_Me_%281576696669%29.jpg/960px-Scallops_for_Me_%281576696669%29.jpg',
    ] },
    { name: 'Oc huong loai lon', categorySlug: 'oc-huong', price: 380000, discountPercent: 5, unit: 'kg', stock: 20, lowStockThreshold: 8, keyword: 'seashell', description: 'Oc huong loai lon, thit gion ngot, thom dac trung bien.', images: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a5/Babylonia_areolata_01.JPG/960px-Babylonia_areolata_01.JPG',
      'https://upload.wikimedia.org/wikipedia/commons/e/e4/Babyloniaareolata.jpg',
    ] },
    { name: 'Ca chi vang kho', categorySlug: 'ca-kho', price: 220000, discountPercent: 0, unit: 'hop', stock: 30, lowStockThreshold: 10, keyword: 'driedfish', description: 'Ca chi vang kho mot nang, thom ngon, an kem com trang.', images: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a3/Dried_fish_1.jpg/960px-Dried_fish_1.jpg',
      'https://upload.wikimedia.org/wikipedia/commons/thumb/6/63/Dried_fish_at_a_Philippine_market.jpg/960px-Dried_fish_at_a_Philippine_market.jpg',
    ] },
    { name: 'Muc kho loai 2', categorySlug: 'muc-kho', price: 420000, discountPercent: 10, unit: 'kg', stock: 14, lowStockThreshold: 6, keyword: 'driedsquid', description: 'Muc kho loai 2, con vua, gia hop ly cho gia dinh.', images: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/9/99/Dried_squid.jpg/960px-Dried_squid.jpg',
      'https://upload.wikimedia.org/wikipedia/commons/thumb/b/bf/Dried_squid_2.jpg/960px-Dried_squid_2.jpg',
    ] },
    { name: 'Tom kho loai 2', categorySlug: 'tom-kho', price: 350000, discountPercent: 0, unit: 'kg', stock: 20, lowStockThreshold: 8, keyword: 'driedshrimp', description: 'Tom kho loai 2, vi ngot tu nhien, thich hop nau canh hoac rang.', images: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a3/Dried_shrimp_Indonesia_udang_kering.JPG/960px-Dried_shrimp_Indonesia_udang_kering.JPG',
      'https://upload.wikimedia.org/wikipedia/commons/thumb/2/22/Dried_river_shrimp.JPG/960px-Dried_river_shrimp.JPG',
    ] },
  ];

  const allProductSeeds: ProductSeed[] = [...productSeeds, ...extraProductSeeds];

  const productIdByName: Record<string, string> = {};

  for (let i = 0; i < allProductSeeds.length; i++) {
    const p = allProductSeeds[i];
    const slug = slugify(p.name);
    const images = p.images ?? [img(p.keyword, i + 1), img(p.keyword, i + 101)];
    const product = await prisma.product.upsert({
      where: { slug },
      update: {
        price: p.price,
        discountPercent: p.discountPercent,
        unit: p.unit,
        stock: p.stock,
        lowStockThreshold: p.lowStockThreshold,
        categoryId: categoryBySlug[p.categorySlug],
        description: p.description,
        images,
      },
      create: {
        name: p.name,
        slug,
        description: p.description,
        price: p.price,
        discountPercent: p.discountPercent,
        unit: p.unit,
        stock: p.stock,
        lowStockThreshold: p.lowStockThreshold,
        categoryId: categoryBySlug[p.categorySlug],
        images,
      },
    });
    productIdByName[p.name] = product.id;
  }

  console.log('Seeding employees...');

  const adminPasswordHash = await bcrypt.hash('admin123', 10);
  const staffPasswordHash = await bcrypt.hash('nhanvien123', 10);

  const admin = await prisma.employee.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      employeeCode: 'NV000',
      name: 'Quan tri vien',
      phone: '0900000000',
      address: 'Hai San Nha Gau HQ',
      dob: new Date('1990-01-01'),
      gender: Gender.KHAC,
      username: 'admin',
      passwordHash: adminPasswordHash,
      role: EmployeeRole.ADMIN,
    },
  });

  const staff1 = await prisma.employee.upsert({
    where: { username: 'staff1' },
    update: {},
    create: {
      employeeCode: 'NV001',
      name: 'Nguyen Van A',
      phone: '0900000001',
      address: '12 Le Loi, Q1, TP.HCM',
      dob: new Date('1997-03-15'),
      gender: Gender.NAM,
      username: 'staff1',
      passwordHash: staffPasswordHash,
      role: EmployeeRole.STAFF,
    },
  });

  const staff2 = await prisma.employee.upsert({
    where: { username: 'staff2' },
    update: {},
    create: {
      employeeCode: 'NV002',
      name: 'Tran Thi B',
      phone: '0900000002',
      address: '45 Nguyen Trai, Q5, TP.HCM',
      dob: new Date('1999-07-22'),
      gender: Gender.NU,
      username: 'staff2',
      passwordHash: staffPasswordHash,
      role: EmployeeRole.STAFF,
    },
  });

  console.log('Seeding discount codes...');

  const haisan10 = await prisma.discountCode.upsert({
    where: { code: 'HAISAN10' },
    update: {},
    create: { code: 'HAISAN10', type: DiscountType.PERCENT, value: 10, maxUses: 100, usedCount: 0, active: true },
  });

  const giam50k = await prisma.discountCode.upsert({
    where: { code: 'GIAM50K' },
    update: {},
    create: { code: 'GIAM50K', type: DiscountType.AMOUNT, value: 50000, maxUses: 50, usedCount: 0, active: true },
  });

  await prisma.discountCode.upsert({
    where: { code: 'VIP20' },
    update: {},
    create: { code: 'VIP20', type: DiscountType.PERCENT, value: 20, maxUses: 20, usedCount: 0, active: true },
  });

  console.log('Seeding demo customer...');

  const customer = await prisma.customer.upsert({
    where: { phone: '0912345678' },
    update: {},
    create: {
      phone: '0912345678',
      name: 'Khach demo',
      address: '78 Tran Hung Dao, Q5, TP.HCM',
      loyaltyPoints: 0,
    },
  });

  console.log('Seeding demo orders...');

  // Only seed orders if this customer doesn't already have any - keeps the
  // seed script safe to re-run without duplicating demo orders.
  const existingOrders = await prisma.order.count({ where: { customerId: customer.id } });
  if (existingOrders === 0) {
    let totalPointsEarned = 0;

    // Order A - COMPLETED, 6 days ago
    {
      const createdAt = daysAgo(6);
      const items = [
        { productId: productIdByName['Tom su song'], name: 'Tom su song', price: finalPrice(320000, 0), quantity: 2 },
        { productId: productIdByName['Ca basa fillet'], name: 'Ca basa fillet', price: finalPrice(95000, 0), quantity: 3 },
      ];
      const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
      const total = subtotal;
      const pointsEarned = Math.floor(total / 1000);
      totalPointsEarned += pointsEarned;

      await prisma.order.create({
        data: {
          code: orderCode(createdAt, 1),
          customerId: customer.id,
          employeeId: staff1.id,
          subtotal,
          discountAmount: 0,
          pointsUsed: 0,
          total,
          status: OrderStatus.COMPLETED,
          note: 'Giao gio hanh chinh',
          createdAt,
          updatedAt: createdAt,
          items: { create: items },
        },
      });
    }

    // Order B - COMPLETED, 4 days ago, uses HAISAN10
    {
      const createdAt = daysAgo(4);
      const items = [
        { productId: productIdByName['Cua gach son'], name: 'Cua gach son', price: finalPrice(650000, 8), quantity: 1 },
        { productId: productIdByName['Ghe xanh'], name: 'Ghe xanh', price: finalPrice(280000, 0), quantity: 2 },
      ];
      const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
      const discountAmount = Math.round(subtotal * 0.1);
      const total = subtotal - discountAmount;
      const pointsEarned = Math.floor(total / 1000);
      totalPointsEarned += pointsEarned;

      await prisma.order.create({
        data: {
          code: orderCode(createdAt, 1),
          customerId: customer.id,
          employeeId: staff2.id,
          discountCodeId: haisan10.id,
          subtotal,
          discountAmount,
          pointsUsed: 0,
          total,
          status: OrderStatus.COMPLETED,
          createdAt,
          updatedAt: createdAt,
          items: { create: items },
        },
      });
      await prisma.discountCode.update({ where: { id: haisan10.id }, data: { usedCount: { increment: 1 } } });
    }

    // Order C - DELIVERING, 2 days ago
    {
      const createdAt = daysAgo(2);
      const items = [
        { productId: productIdByName['Muc ong tuoi'], name: 'Muc ong tuoi', price: finalPrice(210000, 0), quantity: 2 },
        { productId: productIdByName['Ngheu trang'], name: 'Ngheu trang', price: finalPrice(55000, 0), quantity: 5 },
      ];
      const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
      const total = subtotal;

      await prisma.order.create({
        data: {
          code: orderCode(createdAt, 1),
          customerId: customer.id,
          employeeId: staff1.id,
          subtotal,
          discountAmount: 0,
          pointsUsed: 0,
          total,
          status: OrderStatus.DELIVERING,
          createdAt,
          updatedAt: createdAt,
          items: { create: items },
        },
      });
    }

    // Order E - CONFIRMED, 1 day ago, uses GIAM50K
    {
      const createdAt = daysAgo(1);
      const items = [
        { productId: productIdByName['Ca hoi Nauy fillet'], name: 'Ca hoi Nauy fillet', price: finalPrice(380000, 15), quantity: 2 },
        { productId: productIdByName['Bach tuoc tuoi'], name: 'Bach tuoc tuoi', price: finalPrice(240000, 0), quantity: 1 },
      ];
      const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
      const discountAmount = 50000;
      const total = subtotal - discountAmount;

      await prisma.order.create({
        data: {
          code: orderCode(createdAt, 1),
          customerId: customer.id,
          employeeId: staff2.id,
          discountCodeId: giam50k.id,
          subtotal,
          discountAmount,
          pointsUsed: 0,
          total,
          status: OrderStatus.CONFIRMED,
          createdAt,
          updatedAt: createdAt,
          items: { create: items },
        },
      });
      await prisma.discountCode.update({ where: { id: giam50k.id }, data: { usedCount: { increment: 1 } } });
    }

    // Order D - PENDING, today
    {
      const createdAt = daysAgo(0);
      const items = [
        { productId: productIdByName['Tom hum baby'], name: 'Tom hum baby', price: finalPrice(890000, 5), quantity: 1 },
        { productId: productIdByName['Oc huong song'], name: 'Oc huong song', price: finalPrice(340000, 0), quantity: 2 },
      ];
      const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
      const total = subtotal;

      await prisma.order.create({
        data: {
          code: orderCode(createdAt, 1),
          customerId: customer.id,
          subtotal,
          discountAmount: 0,
          pointsUsed: 0,
          total,
          status: OrderStatus.PENDING,
          note: 'Khach hang moi dat, chua xac nhan',
          createdAt,
          updatedAt: createdAt,
          items: { create: items },
        },
      });
    }

    await prisma.customer.update({
      where: { id: customer.id },
      data: { loyaltyPoints: totalPointsEarned },
    });

    console.log(`Seeded 5 demo orders, customer loyaltyPoints = ${totalPointsEarned}`);
  } else {
    console.log('Demo orders already exist - skipping order seeding.');
  }

  console.log('Seed complete.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
