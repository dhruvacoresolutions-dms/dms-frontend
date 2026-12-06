"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { updateAttendanceSettings } from "../api/attendance.api"
import { attendanceKeys } from "../api/attendance-keys"
import type { AttendanceSettingsRequest } from "../api/attendance.types"

export function useUpdateAttendanceSettings(companyUuid: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: AttendanceSettingsRequest) =>
      updateAttendanceSettings(input),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: attendanceKeys.settings(companyUuid),
      })
    },
  })
}
