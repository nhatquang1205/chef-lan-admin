import type { ReactNode } from 'react'
import { Card } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { cn } from '@/lib/utils'

export interface Column<T> {
  header: string
  cell: (row: T) => ReactNode
  // Right-aligned in the table.
  numeric?: boolean
  // The heading of the card on a phone.
  title?: boolean
  footer?: ReactNode
}

interface Props<T> {
  columns: Column<T>[]
  rows: T[]
  rowKey: (row: T) => string | number
  onRowClick?: (row: T) => void
  dimmed?: boolean
}

// Cards on a phone, a table from md up.
export default function DataList<T>({ columns, rows, rowKey, onRowClick, dimmed }: Props<T>) {
  const titles = columns.filter((c) => c.title)
  const fields = columns.filter((c) => !c.title)
  const hasFooter = columns.some((c) => c.footer !== undefined)

  return (
    <div className={cn('transition-opacity', dimmed && 'opacity-60')}>
      <ul className="flex flex-col gap-2 md:hidden">
        {rows.map((row) => (
          <li
            key={rowKey(row)}
            className={cn('rounded-lg border bg-card p-3 text-sm', onRowClick && 'cursor-pointer')}
            onClick={onRowClick && (() => onRowClick(row))}
          >
            {titles.map((column) => (
              <div key={column.header} className="font-medium">
                {column.cell(row)}
              </div>
            ))}
            <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1">
              {fields.map((column) => (
                <div key={column.header} className="min-w-0">
                  <dt className="text-xs text-muted-foreground">{column.header}</dt>
                  <dd className="break-words">{column.cell(row)}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
        {hasFooter && (
          <li className="rounded-lg border bg-muted/50 p-3 text-sm">
            <p className="font-medium">Tổng cộng</p>
            <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1">
              {fields
                .filter((c) => c.footer !== undefined)
                .map((column) => (
                  <div key={column.header}>
                    <dt className="text-xs text-muted-foreground">{column.header}</dt>
                    <dd>{column.footer}</dd>
                  </div>
                ))}
            </dl>
          </li>
        )}
      </ul>

      <Card className="hidden overflow-hidden p-0 md:block">
        <Table>
          <TableHeader>
            <TableRow>
              {columns.map((column) => (
                <TableHead key={column.header} className={cn(column.numeric && 'text-right')}>
                  {column.header}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow
                key={rowKey(row)}
                className={cn(onRowClick && 'cursor-pointer')}
                onClick={onRowClick && (() => onRowClick(row))}
              >
                {columns.map((column) => (
                  <TableCell key={column.header} className={cn(column.numeric && 'text-right tabular-nums')}>
                    {column.cell(row)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
          {hasFooter && (
            <TableFooter>
              <TableRow>
                {columns.map((column, i) => (
                  <TableCell key={column.header} className={cn(column.numeric && 'text-right tabular-nums')}>
                    {i === 0 ? 'Tổng cộng' : column.footer}
                  </TableCell>
                ))}
              </TableRow>
            </TableFooter>
          )}
        </Table>
      </Card>
    </div>
  )
}
