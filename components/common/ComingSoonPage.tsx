import { CalendarClock } from "lucide-react"

import { PageHeader } from "@/components/common/PageHeader"

type ComingSoonPageProps = {
  title: string
  description: string
}

export function ComingSoonPage({
  title,
  description,
}: ComingSoonPageProps) {
  return (
    <div className="flex flex-1 flex-col gap-4">
      <PageHeader title={title} description={description} />
      <section className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-xl border bg-card px-6 py-12 text-center">
        <CalendarClock
          className="size-10 text-muted-foreground"
          aria-hidden="true"
        />
        <h2 className="text-lg font-semibold">Coming soon</h2>
        <p className="max-w-xl text-sm text-muted-foreground">
          This feature is unavailable until its admin API is provided. Please
          check back later.
        </p>
      </section>
    </div>
  )
}
