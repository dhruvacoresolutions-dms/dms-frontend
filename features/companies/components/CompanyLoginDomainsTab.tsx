"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Globe, Plus, Power, Star } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { FieldGroup } from "@/components/ui/field"
import {
  FormCheckboxField,
  FormTextField,
} from "@/components/common/form-fields"
import { LoadingState } from "@/components/common/LoadingState"
import { EmptyState } from "@/components/common/EmptyState"
import { ErrorState } from "@/components/common/ErrorState"
import { ConfirmDialog } from "@/components/common/ConfirmDialog"
import { StatusBadge } from "@/components/common/StatusBadge"
import {
  useCompanyLoginDomains,
  useAddCompanyLoginDomain,
  useSetPrimaryCompanyLoginDomain,
  useSetCompanyLoginDomainStatus,
} from "@/features/companies/hooks/use-company-login-domains"
import {
  loginDomainSchema,
  type LoginDomainFormValues,
} from "@/features/companies/schemas/login-domain.schema"
import type { TenantDomainResponse } from "@/features/companies/api/company.types"
import { useAuthStore } from "@/stores/auth-store"
import { PLATFORM_ADMIN_ROLE } from "@/lib/company-context-header"
import { getApiErrorMessage } from "@/lib/api/api-error"

type PendingAction =
  | { type: "primary"; domain: TenantDomainResponse }
  | { type: "status"; domain: TenantDomainResponse; active: boolean }

export function CompanyLoginDomainsTab({
  companyUuid,
}: {
  companyUuid: string
}) {
  const isPlatformAdmin = useAuthStore(
    (s) => s.session?.user?.roles.includes(PLATFORM_ADMIN_ROLE) ?? false
  )
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState<PendingAction | null>(null)

  const { data, isLoading, error, refetch } =
    useCompanyLoginDomains(companyUuid)
  const addMutation = useAddCompanyLoginDomain(companyUuid)
  const primaryMutation = useSetPrimaryCompanyLoginDomain(companyUuid)
  const statusMutation = useSetCompanyLoginDomainStatus(companyUuid)

  const { control, handleSubmit, reset } = useForm<LoginDomainFormValues>({
    resolver: zodResolver(loginDomainSchema),
    defaultValues: { hostname: "", primary: false },
  })

  if (!isPlatformAdmin) {
    return (
      <EmptyState
        icon={Globe}
        title="Platform administrators only"
        description="Login domains can only be managed by a Platform Super Admin."
      />
    )
  }

  if (isLoading) return <LoadingState />
  if (error) return <ErrorState onRetry={refetch} />

  const allDomains = data ?? []
  const domains = allDomains
    .filter((domain) => domain.application === "ADMIN_WEB")
    .sort((a, b) =>
      a.primary === b.primary
        ? a.hostname.localeCompare(b.hostname)
        : a.primary
          ? -1
          : 1
    )
  const hiddenCount = allDomains.length - domains.length

  const confirmPending = () => {
    if (!pending) return

    if (pending.type === "primary") {
      primaryMutation.mutate(pending.domain.publicId, {
        onSuccess: () => {
          toast.success("Primary login domain updated")
          setPending(null)
        },
        onError: (mutationError) => {
          toast.error(
            getApiErrorMessage(mutationError, "Failed to set primary domain")
          )
        },
      })
      return
    }

    statusMutation.mutate(
      { domainUuid: pending.domain.publicId, active: pending.active },
      {
        onSuccess: () => {
          toast.success(
            pending.active ? "Login domain enabled" : "Login domain disabled"
          )
          setPending(null)
        },
        onError: (mutationError) => {
          toast.error(
            getApiErrorMessage(
              mutationError,
              pending.active
                ? "Failed to enable login domain"
                : "Failed to disable login domain"
            )
          )
        },
      }
    )
  }

  const pendingIsDisable =
    pending?.type === "status" && pending.active === false

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Login Domains</h3>
          <p className="text-sm text-muted-foreground">
            ADMIN_WEB hostnames that resolve to this company. Users can only
            sign in from an active domain listed here.
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger render={<Button size="sm" />}>
            <Plus className="mr-2 size-4" />
            Add Domain
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Login Domain</DialogTitle>
            </DialogHeader>
            <form
              onSubmit={handleSubmit((values) =>
                addMutation.mutate(
                  {
                    hostname: values.hostname,
                    application: "ADMIN_WEB",
                    primary: values.primary,
                  },
                  {
                    onSuccess: () => {
                      toast.success("Login domain added")
                      reset()
                      setOpen(false)
                    },
                    onError: (mutationError) => {
                      toast.error(
                        getApiErrorMessage(
                          mutationError,
                          "Failed to add login domain"
                        )
                      )
                    },
                  }
                )
              )}
              className="space-y-4"
            >
              <FieldGroup>
                <FormTextField
                  control={control}
                  name="hostname"
                  label="Hostname"
                />
                <FormCheckboxField
                  control={control}
                  name="primary"
                  label="Set as primary ADMIN_WEB domain"
                />
              </FieldGroup>
              <p className="text-xs text-muted-foreground">
                Application: <span className="font-medium">ADMIN_WEB</span>.
                Make sure the hostname is added to Vercel and points to this
                app (Cloudflare DNS only, proxy disabled) before users sign
                in on it.
              </p>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={addMutation.isPending}>
                  {addMutation.isPending ? "Adding..." : "Add Domain"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {hiddenCount > 0 ? (
        <p className="text-xs text-muted-foreground">
          {hiddenCount} domain(s) for other applications (SFA_MOBILE /
          LOYALTY_MOBILE) are registered for this company and are not shown
          here.
        </p>
      ) : null}

      {domains.length === 0 ? (
        <EmptyState
          icon={Globe}
          title="No login domains"
          description="No ADMIN_WEB hostnames are registered yet. Company users cannot sign in until one is added."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {domains.map((domain) => {
            const isActive = domain.status === "ACTIVE"
            return (
              <div
                key={domain.publicId}
                className="space-y-3 rounded-lg border p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className="flex items-center gap-2 font-mono text-sm font-medium break-all">
                    <Globe className="size-4 shrink-0 text-muted-foreground" />
                    {domain.hostname}
                  </p>
                  <div className="flex items-center gap-1.5">
                    {domain.primary ? (
                      <Badge>Primary</Badge>
                    ) : null}
                    <StatusBadge status={domain.status} />
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {!domain.primary ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={!isActive}
                      onClick={() =>
                        setPending({ type: "primary", domain })
                      }
                    >
                      <Star className="mr-1.5 size-3.5" />
                      Set Primary
                    </Button>
                  ) : null}
                  <Button
                    type="button"
                    variant={isActive ? "outline" : "default"}
                    size="sm"
                    onClick={() =>
                      setPending({
                        type: "status",
                        domain,
                        active: !isActive,
                      })
                    }
                  >
                    <Power className="mr-1.5 size-3.5" />
                    {isActive ? "Disable" : "Enable"}
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <ConfirmDialog
        open={!!pending}
        onOpenChange={(dialogOpen) => !dialogOpen && setPending(null)}
        title={
          pending?.type === "primary"
            ? "Set primary login domain?"
            : pendingIsDisable
              ? "Disable login domain?"
              : "Enable login domain?"
        }
        description={
          pending?.type === "primary"
            ? `${pending.domain.hostname} will become the primary ADMIN_WEB domain. The previous primary will be demoted.`
            : pendingIsDisable
              ? `${pending?.domain.hostname} will stop resolving logins immediately. Users signed in from this host will be blocked on their next request.`
              : `${pending?.domain.hostname} will resolve logins for this company again.`
        }
        confirmLabel={
          pending?.type === "primary"
            ? "Set as Primary"
            : pendingIsDisable
              ? "Disable"
              : "Enable"
        }
        variant={pendingIsDisable ? "destructive" : "default"}
        isLoading={primaryMutation.isPending || statusMutation.isPending}
        onConfirm={confirmPending}
      />
    </div>
  )
}
