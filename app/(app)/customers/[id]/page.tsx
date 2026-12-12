"use client"

import { use, useState } from "react"
import { useRouter } from "next/navigation"
import { ChevronDown, Pencil, Workflow } from "lucide-react"
import { useAuthStore } from "@/stores/auth-store"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { PageHeader } from "@/components/common/PageHeader"
import { LoadingState } from "@/components/common/LoadingState"
import { ErrorState } from "@/components/common/ErrorState"
import { StatusBadge } from "@/components/common/StatusBadge"
import { PermissionGate } from "@/components/auth/PermissionGate"
import { RouteGate } from "@/components/auth/RouteGate"
import { usePermission } from "@/hooks/use-permission"
import { PERMISSIONS } from "@/lib/permissions"
import { useCustomer } from "@/features/customers/hooks/use-customer"
import { CustomerOverviewTab } from "@/features/customers/components/CustomerOverviewTab"
import { CustomerBankSection } from "@/features/customers/components/CustomerBankSection"
import { CustomerCreditSection } from "@/features/customers/components/CustomerCreditSection"
import { CustomerKycSection } from "@/features/customers/components/CustomerKycSection"
import { CustomerHistoryTab } from "@/features/customers/components/CustomerHistoryTab"
import { CustomerShippingAddressesSection } from "@/features/customers/components/CustomerShippingAddressesSection"
import { CustomerDistributorMappingsSection } from "@/features/customers/components/CustomerDistributorMappingsSection"
import {
  CustomerLifecycleDialog,
  REVIEW_LIFECYCLE_ACTIONS,
  lifecycleActionsFor,
} from "@/features/customers/components/CustomerLifecycleDialog"
import type { CustomerLifecycleAction } from "@/features/customers/api/customer.types"

export default function CustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  return (
    <RouteGate permission={PERMISSIONS.CUSTOMER.VIEW}>
      <CustomerDetailContent params={params} />
    </RouteGate>
  )
}

function CustomerDetailContent({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = use(params)
  const router = useRouter()
  const companyUuid =
    useAuthStore((s) => s.session?.user?.companyUuid) ?? "current"
  const currentUserUuid = useAuthStore((s) => s.session?.user?.userUuid)
  const { has } = usePermission()
  const [lifecycleAction, setLifecycleAction] =
    useState<CustomerLifecycleAction | null>(null)

  const {
    data: customer,
    isLoading,
    error,
    refetch,
  } = useCustomer(companyUuid, id)

  if (isLoading) return <LoadingState message="Loading customer..." />
  if (error || !customer) return <ErrorState onRetry={refetch} />

  // Only rejected customers are locked: approved (ACTIVE) and deactivated
  // customers can still have their profile details corrected.
  const editable = customer.lifecycleStatus !== "REJECTED"
  // Credit terms, bank and KYC entries are managed separately and still follow
  // the draft-stage rules.
  const draftStage =
    customer.lifecycleStatus === "DRAFT" ||
    customer.lifecycleStatus === "REWORK"
  // Approve/reject/rework need CUSTOMER_APPROVE; submit/deactivate/activate
  // need CUSTOMER_MASTER_MANAGE. Hide what the API would refuse.
  const transitions = lifecycleActionsFor(customer.lifecycleStatus).filter(
    (t) => has(t.permission)
  )
  const isCreator = !!currentUserUuid && customer.createdBy === currentUserUuid
  const typeName = customer.displayNames?.customerType

  return (
    <div className="flex flex-1 flex-col gap-4">
      <PageHeader
        backHref="/customers"
        title={customer.shopName}
        description={
          typeName
            ? `${customer.customerCode} · ${typeName}`
            : customer.customerCode
        }
        action={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={customer.lifecycleStatus} />
            {transitions.length > 0 ? (
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button variant="outline">
                      <Workflow className="mr-2 size-4" />
                      Update status
                      <ChevronDown className="ml-2 size-4" />
                    </Button>
                  }
                />
                <DropdownMenuContent align="end" className="w-auto min-w-52">
                  {transitions.map((t) => (
                    <DropdownMenuItem
                      key={t.action}
                      variant={t.destructive ? "destructive" : "default"}
                      disabled={
                        isCreator && REVIEW_LIFECYCLE_ACTIONS.includes(t.action)
                      }
                      title={
                        isCreator && REVIEW_LIFECYCLE_ACTIONS.includes(t.action)
                          ? "You cannot review a customer you created."
                          : undefined
                      }
                      onClick={() => setLifecycleAction(t.action)}
                    >
                      <t.icon className="mr-2 size-4" />
                      {t.label}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            ) : null}
            <PermissionGate permission={PERMISSIONS.CUSTOMER.UPDATE}>
              <Button
                onClick={() => router.push(`/customers/${id}/edit`)}
                disabled={!editable}
                title={
                  editable ? undefined : "Rejected customers cannot be edited."
                }
              >
                <Pencil className="mr-2 size-4" />
                Edit
              </Button>
            </PermissionGate>
          </div>
        }
      />

      {draftStage ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          This customer is in {customer.lifecycleStatus.toLowerCase()}. Profile
          edits, credit terms, and KYC/bank entries can still be changed until
          it is submitted. Pending KYC or bank entries do not block approval —
          they stay on file for follow-up.
        </div>
      ) : editable ? (
        <div className="rounded-lg border bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
          This customer is {customer.lifecycleStatus.toLowerCase()}. Profile
          details, bank accounts, and KYC entries can still be updated. Credit
          terms stay locked outside DRAFT and REWORK.
        </div>
      ) : null}

      <Tabs defaultValue="overview">
        <TabsList className="max-w-full overflow-x-auto">
          <TabsTrigger className="shrink-0" value="overview">
            Overview
          </TabsTrigger>
          <TabsTrigger className="shrink-0" value="bank">
            Bank
          </TabsTrigger>
          <TabsTrigger className="shrink-0" value="credit">
            Credit
          </TabsTrigger>
          <TabsTrigger className="shrink-0" value="kyc">
            KYC
            {customer.kycCount > 0 ? (
              <span className="ml-1 rounded-full bg-muted px-1.5 text-xs tabular-nums">
                {customer.kycCount}
              </span>
            ) : null}
          </TabsTrigger>
          <TabsTrigger className="shrink-0" value="shipping">
            Shipping
          </TabsTrigger>
          <TabsTrigger className="shrink-0" value="distributors">
            Distributors
          </TabsTrigger>
          <TabsTrigger className="shrink-0" value="history">
            History
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="pt-3">
          <CustomerOverviewTab customer={customer} />
        </TabsContent>
        <TabsContent value="bank" className="pt-3">
          <CustomerBankSection
            companyUuid={companyUuid}
            customerUuid={id}
            canAdd={customer.lifecycleStatus !== "REJECTED"}
          />
        </TabsContent>
        <TabsContent value="credit" className="pt-3">
          <CustomerCreditSection
            companyUuid={companyUuid}
            customerUuid={id}
            customerVersion={customer.version}
            editable={draftStage}
          />
        </TabsContent>
        <TabsContent value="kyc" className="pt-3">
          <CustomerKycSection
            companyUuid={companyUuid}
            customerUuid={id}
            canAdd={customer.lifecycleStatus !== "REJECTED"}
          />
        </TabsContent>
        <TabsContent value="shipping" className="pt-3">
          <CustomerShippingAddressesSection
            companyUuid={companyUuid}
            customerUuid={id}
          />
        </TabsContent>
        <TabsContent value="distributors" className="pt-3">
          <CustomerDistributorMappingsSection
            companyUuid={companyUuid}
            customerUuid={id}
          />
        </TabsContent>
        <TabsContent value="history" className="pt-3">
          <CustomerHistoryTab companyUuid={companyUuid} customerUuid={id} />
        </TabsContent>
      </Tabs>

      <CustomerLifecycleDialog
        key={lifecycleAction ?? "none"}
        open={!!lifecycleAction}
        onOpenChange={(open) => !open && setLifecycleAction(null)}
        companyUuid={companyUuid}
        customer={{
          uuid: customer.uuid,
          lifecycleStatus: customer.lifecycleStatus,
          source: customer.source,
          version: customer.version,
          territoryUuid: customer.territoryUuid,
          kycBankComplete: customer.kycBankComplete,
        }}
        action={lifecycleAction}
        onSuccess={() => setLifecycleAction(null)}
      />
    </div>
  )
}
