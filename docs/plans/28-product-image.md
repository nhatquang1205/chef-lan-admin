# Plan 28: stock product images in the catalog, picker and count forms

Why: at shift end sellers count dozens of products on a phone, and several have similar names. A photo next to each
product makes them faster to recognise. Backend: `../chef-lan/docs/stock/plans/08-product-image.md` (API contract
there: `ProductRequest.imageUrl` / `ProductResponse.imageUrl`, and the image upload now accepts
`stock.catalog.manage`).

## Decisions (confirmed)

| | |
|---|---|
| Setting it | Product dialog ("Sản phẩm kho"): pick a file (uploaded on save, converted to WebP by the API) **or** paste an http(s) URL, exactly like `src/features/categories/CategoryDialog.tsx` |
| Where shown | Catalog product table, the product dialog preview, `ProductPicker` items, and the rows of the close / correct, take-over and first-shift count forms |
| No image | A neutral placeholder (icon) of the same size, so rows stay aligned |

## Build

1. `src/lib/api/types.ts`: `ProductResponse.imageUrl?: string | null`; the product request type gets
   `imageUrl: string | null` (always sent: the backend PUT replaces the whole product, null = no image).
2. `src/components/ProductThumb.tsx` (new, small): `{ url?: string | null; size?: 'sm' | 'md'; alt: string }`.
   A square `img` (`object-cover`, rounded, `loading="lazy"`, fixed size so nothing shifts while it loads) or the
   `ImageOff` placeholder. On image load error show the placeholder (a dead link must not show a broken image icon).
   Reuse the styling of the preview in `CategoryDialog.tsx`.
3. `src/features/stock/catalog/ProductDialog.tsx`: add the image field with the same behaviour as `CategoryDialog`
   (pick/replace/remove buttons, "or paste a URL" input, `validateImage` before accepting a file, preview with
   `URL.createObjectURL` and revoke it, upload with `uploadImage(file)` from `src/lib/api/uploads.ts` only when saving,
   then send the returned `url`). Zod: empty or http(s) URL, max 1000. Show upload progress / disable save while
   uploading, as CategoryDialog does. An upload error (e.g. 403 if the account lacks the permission, 413/400 for
   the file) shows the translated message and keeps the dialog open. If extracting a shared image-field component
   from CategoryDialog is clean, do it and use it in both; if not, copy the logic and say so in the notes. Do not
   change CategoryDialog's behaviour.
4. `src/features/stock/catalog/ProductsTab.tsx`: a thumbnail (`sm`) before the product name in each row, on desktop
   and in the mobile layout.
5. `src/components/ProductPicker.tsx`: `PickerProduct` gets `imageUrl?: string | null`; each option shows a `sm`
   thumbnail before the label, and the trigger button shows the selected product's thumbnail. `extra` products
   without an image show the placeholder. Search still matches on the text label.
6. Count rows (`src/features/stock/shift/`):
   - `rows.ts`: `StockRow.imageUrl: string | null`. `fromProduct` takes it from the product. `fromLine` has no image
     in the line: `buildRows` looks it up in the tracked products by `productId`, else null (a line for a product that
     is no longer tracked or was deleted shows the placeholder; do not fetch more products for it).
   - The row renderers in `CloseForm.tsx` (`CloseRow`), `TakeOverCard.tsx` and `FirstShift.tsx`: a `md` thumbnail at
     the left of the product name. Check 375 px: the quantity inputs must keep their width; the name may wrap.
   - The close-form draft (`closeDraft.ts`) stores form values only: do not add images to it.
7. Error translations: if the backend returns a new code for this (it should not), add it; `ImageUrl` validation
   errors map onto the field.

## Done when

- `pnpm lint` and `pnpm build` pass.
- Against the local backend with plan 8 in (BFF 5060, stock API 5061, courses API 5059), local DB only:
  - as an `@example.com` staff account with only `stock.catalog.manage`: upload a JPEG in the product dialog, save,
    see it in the table; replace it with a pasted URL; remove it. (If local B2 is not configured, test the URL path
    and say so.)
  - the picker (batches screen) and the close, take-over and first-shift forms show the thumbnail and the placeholder.
  - headless Chrome at 375 px and 1280 px for the catalog, the picker open, and the close form.
- `docs/spec.md`: row 28.

## Implementation notes

Implemented 2026-12-25 (not committed).

**Files**
- New: `src/components/ProductThumb.tsx`, `src/components/ImageField.tsx` (the picker block extracted from
  `CategoryDialog`, used by both dialogs; the preview is passed in, so the category preview is unchanged),
  `src/lib/imageUrl.ts` (`isHttpUrl` and the zod URL rule, shared by both).
- Changed: `types.ts`, `ProductDialog.tsx`, `CategoryDialog.tsx`, `ProductsTab.tsx`, `ProductPicker.tsx`, `rows.ts`,
  `ProductRows.tsx` (new `RowProduct`: thumbnail + `ProductCell`), `CloseForm.tsx`, `TakeOverCard.tsx`,
  `FirstShift.tsx`. `closeDraft.ts` untouched; no new error codes.

**Differences from the plan**
- The product dialog's save button is disabled while the form is submitting, so it covers the upload too (in
  `CategoryDialog` it only covers the save call; left as is). There is a spinner, no percentage.
- The dialog preview is a large `ProductThumb`, so a dead URL shows the placeholder there too.
- `ProductsTab` has no separate mobile layout (one scrolling table), so there is one thumbnail cell.
- In the picker trigger the thumbnail is 24 px, to fit the `h-8` button.

**Verified** (`pnpm lint`, `pnpm build`; headless Chrome, 1280 and 375 px, local APIs and BFF on a throwaway database
`cheflan_fe28`, since dropped; B2 pointed at a fake S3 server on localhost)
- Staff with only `stock.catalog.manage`: upload a JPEG and see it in the table, replace with a pasted URL, remove;
  `ftp://` refused under the field; storage down gives the translated toast and the dialog stays open.
- Catalog table, picker (batches screen and waste line; search still works), first-shift, close and take-over rows
  show the image or the placeholder, including a dead link. A close-form line for a product no longer tracked shows
  the placeholder. No horizontal page overflow; quantity inputs keep their width.
- Category dialog: URL validation and saving with an uploaded file.

**Not verified**: an upload to real B2; a 403 or 413 answer from the upload (same toast path as the storage error);
the correct-close form (same rows component as close).

**Worth knowing**
- At 375 px the take-over row leaves about 80 px for the name, so long names wrap to three lines.
- In the waste picker, a product that is no longer tracked shows the placeholder even if it has an image (`extra`
  entries come from session lines, which carry none).
- As in the category dialog, an upload whose product save then fails leaves the image in the bucket, and saving
  again uploads it again.
