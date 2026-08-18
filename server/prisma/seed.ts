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

async function upsertCategory(name: string, parentId: string | null) {
  const slug = slugify(name);
  return prisma.category.upsert({
    where: { slug },
    update: { name, parentId },
    create: { name, slug, parentId },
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
}

async function main() {
  console.log('Seeding categories...');

  const tom = await upsertCategory('Tom', null);
  const tomSu = await upsertCategory('Tom su', tom.id);
  const tomThe = await upsertCategory('Tom the', tom.id);
  const tomHum = await upsertCategory('Tom hum', tom.id);

  const cuaGhe = await upsertCategory('Cua - Ghe', null);
  const cuaBien = await upsertCategory('Cua bien', cuaGhe.id);
  const ghe = await upsertCategory('Ghe', cuaGhe.id);

  const caBien = await upsertCategory('Ca bien', null);
  const caHoi = await upsertCategory('Ca hoi', caBien.id);
  const caThu = await upsertCategory('Ca thu', caBien.id);
  const caBasa = await upsertCategory('Ca basa', caBien.id);

  const mucBachTuoc = await upsertCategory('Muc - Bach tuoc', null);
  const mucTuoi = await upsertCategory('Muc tuoi', mucBachTuoc.id);
  const bachTuoc = await upsertCategory('Bach tuoc', mucBachTuoc.id);

  const ngheuSoOc = await upsertCategory('Ngheu - So - Oc', null);
  const ngheu = await upsertCategory('Ngheu', ngheuSoOc.id);
  const soDiep = await upsertCategory('So diep', ngheuSoOc.id);
  const ocHuong = await upsertCategory('Oc huong', ngheuSoOc.id);

  const haiSanKho = await upsertCategory('Hai san kho', null);
  const caKho = await upsertCategory('Ca kho', haiSanKho.id);
  const mucKho = await upsertCategory('Muc kho', haiSanKho.id);
  const tomKho = await upsertCategory('Tom kho', haiSanKho.id);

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

  const productIdByName: Record<string, string> = {};

  for (let i = 0; i < productSeeds.length; i++) {
    const p = productSeeds[i];
    const slug = slugify(p.name);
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
        images: [img(p.keyword, i + 1), img(p.keyword, i + 101)],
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
        images: [img(p.keyword, i + 1), img(p.keyword, i + 101)],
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
      address: 'Hai San Ba Chai HQ',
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
