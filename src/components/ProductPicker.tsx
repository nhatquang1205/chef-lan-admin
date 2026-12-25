import { useQuery } from '@tanstack/react-query'
import { ChevronsUpDown } from 'lucide-react'
import { useState } from 'react'
import ProductThumb from '@/components/ProductThumb'
import { Button } from '@/components/ui/button'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { listProducts } from '@/lib/api/stock'
import { cn } from '@/lib/utils'

export interface PickerProduct {
  id: number
  code: string
  name: string
  unit: string
  imageUrl?: string | null
}

const label = (product: PickerProduct) => `${product.code} — ${product.name} (${product.unit})`

interface Props {
  id?: string
  value: number | null
  onChange: (productId: number) => void
  // Products that stay usable although they are no longer stock-tracked (already in a session or a batch).
  extra?: PickerProduct[]
  invalid?: boolean
}

export default function ProductPicker({ id, value, onChange, extra = [], invalid }: Props) {
  const [open, setOpen] = useState(false)
  const products = useQuery({
    queryKey: ['stock', 'products', { trackStock: true }],
    queryFn: () => listProducts({ trackStock: true }),
  })

  const tracked: PickerProduct[] = products.data ?? []
  const options = [...tracked, ...extra.filter((e) => !tracked.some((p) => p.id === e.id))]
  const selected = options.find((p) => p.id === value)

  return (
    <Popover open={open} onOpenChange={setOpen} modal>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-invalid={invalid}
          className="w-full min-w-0 justify-between font-normal"
        >
          <span className="flex min-w-0 items-center gap-2">
            {selected && <ProductThumb url={selected.imageUrl} alt="" className="size-6" />}
            <span className={cn('truncate', !selected && 'text-muted-foreground')}>
              {selected ? label(selected) : 'Chọn sản phẩm'}
            </span>
          </span>
          <ChevronsUpDown className="opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-(--radix-popover-trigger-width) min-w-72 p-0" align="start">
        <Command>
          <CommandInput placeholder="Tìm theo mã hoặc tên..." />
          <CommandList>
            <CommandEmpty>
              {products.isError ? 'Không tải được sản phẩm.' : products.isPending ? 'Đang tải…' : 'Không có sản phẩm.'}
            </CommandEmpty>
            <CommandGroup>
              {options.map((product) => (
                <CommandItem
                  key={product.id}
                  value={`${product.code} ${product.name}`}
                  data-checked={product.id === value}
                  className="py-2.5"
                  onSelect={() => {
                    onChange(product.id)
                    setOpen(false)
                  }}
                >
                  <ProductThumb url={product.imageUrl} alt="" />
                  {label(product)}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
