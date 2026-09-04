import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Category } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { slugify } from '../common/utils/slugify';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

interface CategoryTreeNode extends Category {
  children: CategoryTreeNode[];
}

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  private async generateUniqueSlug(name: string, excludeId?: string): Promise<string> {
    const base = slugify(name) || 'danh-muc';
    let slug = base;
    let counter = 1;
    // eslint-disable-next-line no-constant-condition
    while (true) {
      const existing = await this.prisma.category.findUnique({ where: { slug } });
      if (!existing || existing.id === excludeId) break;
      counter += 1;
      slug = `${base}-${counter}`;
    }
    return slug;
  }

  async findTree(): Promise<CategoryTreeNode[]> {
    const all = await this.prisma.category.findMany({ orderBy: { name: 'asc' } });
    const byId = new Map<string, CategoryTreeNode>();
    all.forEach((c) => byId.set(c.id, { ...c, children: [] }));

    const roots: CategoryTreeNode[] = [];
    byId.forEach((node) => {
      if (node.parentId) {
        const parent = byId.get(node.parentId);
        if (parent) {
          parent.children.push(node);
          return;
        }
      }
      roots.push(node);
    });

    return roots;
  }

  findFlat() {
    return this.prisma.category.findMany({ orderBy: { name: 'asc' } });
  }

  async findOne(id: string) {
    const category = await this.prisma.category.findUnique({ where: { id } });
    if (!category) throw new NotFoundException('Category not found');
    return category;
  }

  /**
   * Returns [id, ...all descendant ids] for a given category - used by the
   * products module so that `GET /products?categoryId=` also matches
   * products in subcategories.
   */
  async getSelfAndDescendantIds(categoryId: string): Promise<string[]> {
    const all = await this.prisma.category.findMany({ select: { id: true, parentId: true } });
    const childrenOf = new Map<string, string[]>();
    all.forEach((c) => {
      if (!c.parentId) return;
      const list = childrenOf.get(c.parentId) || [];
      list.push(c.id);
      childrenOf.set(c.parentId, list);
    });

    const result: string[] = [];
    const stack = [categoryId];
    while (stack.length) {
      const current = stack.pop()!;
      result.push(current);
      const children = childrenOf.get(current) || [];
      stack.push(...children);
    }
    return result;
  }

  async create(dto: CreateCategoryDto) {
    if (dto.parentId) {
      await this.findOne(dto.parentId);
    }
    const slug = await this.generateUniqueSlug(dto.name);
    return this.prisma.category.create({
      data: { name: dto.name, slug, parentId: dto.parentId || null, image: dto.image || null },
    });
  }

  async update(id: string, dto: UpdateCategoryDto) {
    await this.findOne(id);

    if (dto.parentId) {
      if (dto.parentId === id) {
        throw new BadRequestException('A category cannot be its own parent');
      }
      const descendants = await this.getSelfAndDescendantIds(id);
      if (descendants.includes(dto.parentId)) {
        throw new BadRequestException('Cannot move a category under its own descendant');
      }
      await this.findOne(dto.parentId);
    }

    const data: Record<string, unknown> = {};
    if (dto.name) {
      data.name = dto.name;
      data.slug = await this.generateUniqueSlug(dto.name, id);
    }
    if (dto.parentId !== undefined) {
      data.parentId = dto.parentId || null;
    }
    if (dto.image !== undefined) {
      data.image = dto.image || null;
    }

    return this.prisma.category.update({ where: { id }, data });
  }

  async remove(id: string) {
    await this.findOne(id);

    const [childrenCount, productsCount] = await Promise.all([
      this.prisma.category.count({ where: { parentId: id } }),
      this.prisma.product.count({ where: { categoryId: id } }),
    ]);

    if (childrenCount > 0) {
      throw new BadRequestException('Cannot delete a category that has subcategories');
    }
    if (productsCount > 0) {
      throw new BadRequestException('Cannot delete a category that has products');
    }

    await this.prisma.category.delete({ where: { id } });
    return { deleted: true };
  }
}
