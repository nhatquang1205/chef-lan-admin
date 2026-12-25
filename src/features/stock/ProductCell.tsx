interface Props {
  item: { productCode: string; productName: string; unit: string }
}

export default function ProductCell({ item }: Props) {
  return (
    <div className="min-w-0">
      <p className="font-medium break-words">{item.productName}</p>
      <p className="text-xs font-normal text-muted-foreground">
        {item.productCode} · {item.unit}
      </p>
    </div>
  )
}
