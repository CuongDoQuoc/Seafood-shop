import { Prisma } from '@prisma/client';

type TxClient = Prisma.TransactionClient;

/**
 * Generates a human-readable, unique order code in the form
 * DH-YYYYMMDD-NNN, e.g. DH-20260818-001. Must be called with a
 * transaction client so the count-then-create is consistent with the
 * surrounding order-creation transaction.
 */
export async function generateOrderCode(tx: TxClient, date: Date = new Date()): Promise<string> {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const prefix = `DH-${y}${m}${d}-`;

  const count = await tx.order.count({ where: { code: { startsWith: prefix } } });
  let seq = count + 1;
  let code = `${prefix}${String(seq).padStart(3, '0')}`;

  // Extremely unlikely under normal load, but guard against a race where
  // two orders compute the same sequence number concurrently.
  // eslint-disable-next-line no-constant-condition
  while (await tx.order.findUnique({ where: { code } })) {
    seq += 1;
    code = `${prefix}${String(seq).padStart(3, '0')}`;
  }

  return code;
}
