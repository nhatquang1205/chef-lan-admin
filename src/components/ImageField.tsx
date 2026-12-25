import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Upload, X } from 'lucide-react'
import type { UseFormRegisterReturn } from 'react-hook-form'
import FieldLabel from '@/components/FieldLabel'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { validateImage } from '@/lib/api/uploads'
import { isHttpUrl } from '@/lib/imageUrl'

interface Props {
  label: string
  // The URL field of the form; a picked file takes its place and is uploaded by the caller on save.
  url: string
  urlInput: UseFormRegisterReturn
  urlError?: string
  onClearUrl: () => void
  file: File | null
  onFileChange: (file: File | null) => void
  preview: (src: string | null) => ReactNode
}

export default function ImageField({
  label,
  url,
  urlInput,
  urlError,
  onClearUrl,
  file,
  onFileChange,
  preview,
}: Props) {
  const fileInput = useRef<HTMLInputElement>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const [objectUrl, setObjectUrl] = useState<string | null>(null)
  const [showUrlInput, setShowUrlInput] = useState(false)

  const previewRef = useRef<string | null>(null)

  useEffect(() => () => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current)
  }, [])

  const replaceFile = (picked: File | null) => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current)
    previewRef.current = picked ? URL.createObjectURL(picked) : null
    setObjectUrl(previewRef.current)
    onFileChange(picked)
  }

  const src = file ? objectUrl : isHttpUrl(url.trim()) ? url.trim() : null

  const pick = (picked: File | undefined) => {
    if (!picked) return
    const problem = validateImage(picked)
    if (problem) {
      setFileError(problem)
      return
    }
    setFileError(null)
    replaceFile(picked)
    setShowUrlInput(false)
    onClearUrl()
  }

  const clearImage = () => {
    replaceFile(null)
    setFileError(null)
    setShowUrlInput(false)
    onClearUrl()
  }

  return (
    <div className="flex flex-col gap-3">
      <FieldLabel>{label}</FieldLabel>
      <div className="flex flex-wrap items-start gap-4">
        {preview(src)}
        <div className="flex flex-col items-start gap-2">
          <input
            ref={fileInput}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              pick(e.target.files?.[0])
              e.target.value = ''
            }}
          />
          <Button type="button" variant="outline" size="sm" onClick={() => fileInput.current?.click()}>
            <Upload /> Tải ảnh lên
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              replaceFile(null)
              setFileError(null)
              setShowUrlInput(true)
            }}
          >
            Dùng đường dẫn
          </Button>
          {(file || url.trim() !== '' || showUrlInput) && (
            <Button type="button" variant="ghost" size="sm" onClick={clearImage}>
              <X /> Xóa ảnh
            </Button>
          )}
          <p className="text-xs text-muted-foreground">JPEG, PNG hoặc WebP, tối đa 15 MB.</p>
        </div>
      </div>
      {(showUrlInput || (!file && url !== '')) && (
        <Input aria-label="Đường dẫn ảnh" placeholder="https://..." aria-invalid={!!urlError} {...urlInput} />
      )}
      {(fileError ?? urlError) && <p className="text-sm text-destructive">{fileError ?? urlError}</p>}
    </div>
  )
}
