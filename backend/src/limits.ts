import type { Prisma } from "../generated/prisma/client";

export class GuestLimitExceededError extends Error {
  readonly status = 403;

  constructor(message: string) {
    super(message);
    this.name = "GuestLimitExceededError";
  }
}

export class WeddingNotFoundInTxError extends Error {
  readonly status = 404;

  constructor(message = "Wedding not found") {
    super(message);
    this.name = "WeddingNotFoundInTxError";
  }
}

/**
 * Acquires a row-level exclusive lock on the target Wedding within an active
 * transaction, counts committed Guest rows with a locking read, and verifies
 * that adding `incomingCount` guests does not exceed `Tenant.maxGuestsPerWedding`.
 * Serializes concurrent guest creation/moves on the same wedding without schema changes.
 */
export async function reserveGuestCapacityInTx(
  tx: Prisma.TransactionClient,
  weddingId: string,
  incomingCount: number
): Promise<{ currentCount: number; maxGuestsPerWedding: number }> {
  if (!Number.isInteger(incomingCount) || incomingCount < 1) {
    throw new Error("incomingCount must be a positive integer");
  }

  const lockedWeddings = await tx.$queryRaw<Array<{ id: string; tenantId: string }>>`
    SELECT id, tenantId FROM \`Wedding\` WHERE id = ${weddingId} FOR UPDATE
  `;
  const lockedWedding = lockedWeddings[0];
  if (!lockedWedding) {
    throw new WeddingNotFoundInTxError("Wedding not found");
  }

  const tenant = await tx.tenant.findUnique({
    where: { id: lockedWedding.tenantId },
    select: { maxGuestsPerWedding: true },
  });
  const maxGuestsPerWedding = tenant?.maxGuestsPerWedding ?? 1000;

  const countRows = await tx.$queryRaw<Array<{ cnt: bigint | number }>>`
    SELECT COUNT(*) AS cnt FROM \`Guest\` WHERE weddingId = ${weddingId} FOR UPDATE
  `;
  const currentCount = Number(countRows[0]?.cnt ?? 0);

  if (currentCount + incomingCount > maxGuestsPerWedding) {
    const remaining = Math.max(0, maxGuestsPerWedding - currentCount);
    throw new GuestLimitExceededError(
      incomingCount > 1
        ? `Forbidden: Importing ${incomingCount} guests would exceed the wedding guest limit (${currentCount}/${maxGuestsPerWedding}, remaining capacity: ${remaining})`
        : `Forbidden: Guest limit reached (${currentCount}/${maxGuestsPerWedding}) for current plan`
    );
  }

  return { currentCount, maxGuestsPerWedding };
}
