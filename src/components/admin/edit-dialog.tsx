import type { ReactNode } from 'react'
import { Button } from '#/components/ui/button'
import { Dialog, DialogContent, DialogTitle } from '#/components/ui/dialog'

/** Dialog wrapping a small edit form (categories, discount codes, shipping zones…). */
export function EditDialog({
  open,
  onOpenChange,
  title,
  onSubmit,
  busy,
  error,
  onDelete,
  children,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  title: string
  onSubmit: () => void
  busy?: boolean
  error?: string | null
  onDelete?: () => void
  children: ReactNode
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-2xl bg-paper sm:max-w-lg">
        <DialogTitle className="font-display text-2xl font-normal">{title}</DialogTitle>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            onSubmit()
          }}
        >
          {children}
          {error && <p className="text-sm font-medium text-destructive">{error}</p>}
          <div className="flex items-center gap-2 pt-2">
            {onDelete && (
              <Button
                type="button"
                variant="ghost"
                className="text-red-700 hover:bg-red-50"
                onClick={() => {
                  if (window.confirm('Jeni të sigurt? Ky veprim nuk kthehet mbrapsht.')) onDelete()
                }}
              >
                Fshi
              </Button>
            )}
            <Button type="button" variant="ghost" className="ml-auto" onClick={() => onOpenChange(false)}>
              Anulo
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? 'Po ruhet…' : 'Ruaj'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
