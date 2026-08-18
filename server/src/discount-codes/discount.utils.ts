import { BadRequestException } from '@nestjs/common';
import { DiscountCode } from '@prisma/client';

/**
 * Pure function that validates a discount code's business rules and
 * computes the discount amount for a given subtotal. Never trusts a
 * client-supplied discount amount - always recomputed server-side from
 * the DiscountCode row + the server-computed subtotal.
 *
 * Throws BadRequestException with a user-facing message if the code
 * cannot be applied.
 */
export function computeDiscountAmount(discountCode: DiscountCode, subtotal: number): number {
  if (!discountCode.active) {
    throw new BadRequestException('Discount code is not active');
  }
  if (discountCode.expiresAt && discountCode.expiresAt < new Date()) {
    throw new BadRequestException('Discount code has expired');
  }
  if (discountCode.maxUses !== null && discountCode.usedCount >= discountCode.maxUses) {
    throw new BadRequestException('Discount code has reached its usage limit');
  }
  if (subtotal <= 0) {
    throw new BadRequestException('Subtotal must be greater than 0 to apply a discount code');
  }

  let amount: number;
  if (discountCode.type === 'PERCENT') {
    amount = Math.round((subtotal * discountCode.value) / 100);
  } else {
    amount = discountCode.value;
  }

  return Math.min(amount, subtotal);
}
