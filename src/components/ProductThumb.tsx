import { ImageOff } from 'lucide-react'
import { useState } from 'react'
import { cn } from '@/lib/utils'

const SIZES = { sm: 'size-8', md: 'size-12' }

interface Props {
  url?: string | null
  size?: keyof typeof SIZES
  alt: string
  className?: string
}

export default function ProductThumb({ url, size = 'sm', alt, className }: Props) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)

  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center overflow-hidden rounded-md border bg-muted text-muted-foreground',
        SIZES[size],
        className,
      )}
    >
      {url && url !== failedUrl ? (
        <img
          src={url}
          alt={alt}
          loading="lazy"
          className="size-full object-cover"
          onError={() => setFailedUrl(url)}
        />
      ) : (
        <ImageOff className="size-4" aria-hidden />
      )}
    </span>
  )
}
