import { captureRuntimeInstance, getRuntimeKey } from "@/lib/runtime-switch"
import { applyFormSelection, resolveBlockingRequestTarget, waitForConnectionOrThrow } from "./session-actions"
import { useSessionUIStore } from "./session-ui-store"

export async function applyPageReplySelection(sessionId: string): Promise<() => void> {
  const isCurrentRuntime = captureRuntimeInstance()
  const runtimeKey = getRuntimeKey()
  await waitForConnectionOrThrow()
  const { record, directory } = await resolveBlockingRequestTarget(
    sessionId,
    useSessionUIStore.getState().getDirectoryForSession(sessionId) ?? undefined,
  )
  const settle = await applyFormSelection(record, sessionId, directory, runtimeKey)
  if (!isCurrentRuntime()) throw new Error("The answer was not sent because the runtime changed.")
  return () => {
    if (isCurrentRuntime()) settle()
  }
}
