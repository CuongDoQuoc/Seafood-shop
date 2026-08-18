import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, Product } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { slugify } from '../common/utils/slugify';
import { computeFinalPrice } from '../common/utils/pricing';
import { CategoriesService } from '../categories/categories.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { QueryProductsDto } from './dto/query-products.dto';

function withComputed(product: Product & { category?: unknown }) {
  return {
    ...product,
    finalPrice: computeFinalPrice(product.price, product.discountPercent),
    lowStock: product.stock <= product.lowStockThreshold,
  };
}

@Injectable()
export class ProductsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly categoriesService: CategoriesService,
  ) {}

  private async generateUniqueSlug(name: string, excludeId?: string): Promise<string> {
    const base = slugify(name) || 'san-pham';
    let slug = base;
    let counter = 1;
    // eslint-disable-next-line no-constant-condition
    while (true) {
      const existing = await this.prisma.product.findUnique({ where: { slug } });
      if (!existing || existing.id === excludeId) break;
      counter += 1;
      slug = `${base}-${counter}`;
    }
    return slug;
  }

  async findAll(query: QueryProductsDto) {
    const where: Prisma.ProductWhereInput = {};

    if (query.categoryId) {
      const ids = await this.categoriesService.getSelfAndDescendantIds(query.categoryId);
      where.categoryId = { in: ids };
    }

    if (query.q) {
      where.OR = [
        { name: { contains: query.q, mode: 'insensitive' } },
        { description: { contains: query.q, mode: 'insensitive' } },
      ];
    }

    if (query.onSale) {
      where.discountPercent = { gt: 0 };
    }

    const products = await this.prisma.product.findMany({
      where,
      include: { category: true },
      orderBy: { createdAt: 'desc' },
    });

    return products.map(withComputed);
  }

  async findOne(id: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: { category: true },
    });
    if (!product) throw new NotFoundException('Product not found');
    return withComputed(product);
  }

  async findRelated(id: string, take = 8) {
    const product = await this.prisma.product.findUnique({ where: { id } });
    if (!product) throw new NotFoundException('Product not found');

    const related = await this.prisma.product.findMany({
      where: { categoryId: product.categoryId, id: { not: id } },
      include: { category: true },
      take,
      orderBy: { createdAt: 'desc' },
    });

    return related.map(withComputed);
  }

  async create(dto: CreateProductDto) {
    await this.categoriesService.findOne(dto.categoryId);
    const slug = await this.generateUniqueSlug(dto.name);

    const product = await this.prisma.product.create({
      data: {
        name: dto.name,
        slug,
        description: dto.description || '',
        price: dto.price,
        discountPercent: dto.discountPercent ?? 0,
        unit: dto.unit,
        stock: dto.stock,
        lowStockThreshold: dto.lowStockThreshold ?? 5,
        categoryId: dto.categoryId,
        images: dto.images ?? [],
      },
      include: { category: true },
    });

    return withComputed(product);
  }

  async update(id: string, dto: UpdateProductDto) {
    const existing = await this.prisma.product.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Product not found');

    if (dto.categoryId) {
      await this.categoriesService.findOne(dto.categoryId);
    }

    const data: Prisma.ProductUpdateInput = {};
    if (dto.name) {
      data.name = dto.name;
      data.slug = await this.generateUniqueSlug(dto.name, id);
    }
    if (dto.description !== undefined) data.description = dto.description;
    if (dto.price !== undefined) data.price = dto.price;
    if (dto.discountPercent !== undefined) data.discountPercent = dto.discountPercent;
    if (dto.unit !== undefined) data.unit = dto.unit;
    if (dto.stock !== undefined) data.stock = dto.stock;
    if (dto.lowStockThreshold !== undefined) data.lowStockThreshold = dto.lowStockThreshold;
    if (dto.categoryId !== undefined) {
      data.category = { connect: { id: dto.categoryId } };
    }
    if (dto.images !== undefined) data.images = dto.images;

    const product = await this.prisma.product.update({
      where: { id },
      data,
      include: { category: true },
    });

    return withComputed(product);
  }

  async remove(id: string) {
    const existing = await this.prisma.product.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Product not found');

    try {
      await this.prisma.product.delete({ where: { id } });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2003') {
        throw new BadRequestException(
          'Cannot delete a product that already has orders referencing it',
        );
      }
      throw err;
    }

    return { deleted: true };
  }
}
