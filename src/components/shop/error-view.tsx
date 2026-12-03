import { useRouter, type ErrorComponentProps } from '@tanstack/react-router'
import { Button } from '../ui/button'

export function ErrorView({ error }: ErrorComponentProps) {
  const router = useRouter()
  if (import.meta.env.DEV) console.error(error)
  return (
    <section className="mx-auto flex min-h-[50vh] max-w-xl flex-col items-center justify-center px-6 py-24 text-center">
      <p className="eyebrow">Na vjen keq</p>
      <h1 className="mt-3 text-4xl">Diçka nuk shkoi si duhet</h1>
      <p className="mt-4 text-ink-soft">Provoni ta rifreskoni faqen. Nëse problemi vazhdon, na shkruani në WhatsApp.</p>
      <Button className="mt-8" onClick={() => router.invalidate()}>
        Provo përsëri
      </Button>
    </section>
  )
}
