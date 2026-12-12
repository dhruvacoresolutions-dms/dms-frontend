"use client"

import * as React from "react"
import { useQueryClient } from "@tanstack/react-query"
import {
  BulkImportDialog,
  type ImportJobDiagnostic,
  type ImportJobStatus,
} from "@/components/common/BulkImportDialog"
import { customerKeys } from "../api/customer-keys"
import {
  downloadCustomerImportResults,
  getCustomerImportJob,
  getCustomerImportTemplate,
  uploadCustomerImport,
} from "../api/customer.api"
import type { CustomerImportResult } from "../api/customer.types"

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  companyUuid: string
  onUploadComplete?: () => void
}

/** The template serves XLSX only, so no CSV button is offered. */
const TEMPLATE_FORMAT = "xlsx" as const
const MAX_FILE_BYTES = 5 * 1024 * 1024

/**
 * Row diagnostics of a partial import. The upload already returns them, but a
 * job fetched afterwards may only carry `rowErrors`, so normalise both.
 */
function toDiagnostics(result: {
  diagnostics?: CustomerImportResult["diagnostics"]
  rowErrors?: CustomerImportResult["rowErrors"]
}): ImportJobDiagnostic[] {
  const fromDiagnostics = (result.diagnostics ?? []).map((d) => ({
    sheet: d.sheet,
    rowNumber: d.rowNumber ?? 0,
    entityKey: d.entityKey,
    field: d.field,
    rejectedValue: d.rejectedValue,
    errorCode: d.errorCode,
    reason: d.reason ?? d.message,
  }))
  if (fromDiagnostics.length > 0) return fromDiagnostics
  return (result.rowErrors ?? []).map((d) => ({
    rowNumber: d.rowNumber ?? 0,
    entityKey: d.entityKey,
    field: d.field,
    errorCode: d.errorCode,
    reason: d.reason ?? d.message,
  }))
}

export function CustomerBulkImportDialog({
  open,
  onOpenChange,
  companyUuid,
  onUploadComplete,
}: Props) {
  const queryClient = useQueryClient()

  const invalidate = React.useCallback(() => {
    void queryClient.invalidateQueries({
      queryKey: customerKeys.imports(companyUuid),
    })
    void queryClient.invalidateQueries({
      queryKey: customerKeys.lists(companyUuid),
    })
    onUploadComplete?.()
  }, [queryClient, companyUuid, onUploadComplete])

  return (
    <BulkImportDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Bulk import customers"
      description="Upload an Excel file built from the 35-column template. Every valid row is created and submitted for approval (rows that cannot be submitted stay draft and are reported), even when other rows fail, so check the row errors below and re-upload only the failed rows."
      dropzoneLabel="Drop the customer Excel file here"
      dropzoneDescription="Excel (.xlsx), sheet 'Customers', up to 1000 rows and 5 MB"
      accept=".xlsx"
      maxSize={MAX_FILE_BYTES}
      templateFileName="customers-import-template"
      templateFormats={[TEMPLATE_FORMAT]}
      getTemplate={() => getCustomerImportTemplate(companyUuid)}
      uploadFn={async (file) => {
        const { result, jobUuid } = await uploadCustomerImport(
          companyUuid,
          file
        )
        // BulkImportDialog reads `jobUuid` to enable the results download and
        // to re-read the job for its diagnostics.
        return { ...result, jobUuid }
      }}
      getJobStatus={async (jobUuid): Promise<ImportJobStatus> => {
        const job = await getCustomerImportJob(companyUuid, jobUuid)
        return {
          status: job.status,
          totalRows: job.totalRows,
          successRows: job.successRows,
          failedRows: job.failedRows,
          diagnostics: toDiagnostics(job),
        }
      }}
      getJobResults={(jobUuid) =>
        downloadCustomerImportResults(companyUuid, jobUuid, "csv")
      }
      onUploadComplete={invalidate}
    />
  )
}
