import { SortOrder } from '../types';

export function resolveSort(
  sortBy: unknown,
  sortOrder: unknown,
  allowedColumns: Record<string, string>,
  defaultKey: string,
  defaultOrder: SortOrder = 'asc'
): { columnSql: string; orderSql: 'ASC' | 'DESC' } {
  const key = typeof sortBy === 'string' && sortBy in allowedColumns ? sortBy : defaultKey;
  const normalizedOrder =
    typeof sortOrder === 'string' && sortOrder.toLowerCase() === 'desc'
      ? 'DESC'
      : typeof sortOrder === 'string' && sortOrder.toLowerCase() === 'asc'
        ? 'ASC'
        : defaultOrder === 'desc'
          ? 'DESC'
          : 'ASC';

  return {
    columnSql: allowedColumns[key],
    orderSql: normalizedOrder,
  };
}
