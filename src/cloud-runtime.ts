import type { RuntimeState } from "./domain";
import { compileCurrentAction, isCurrentAction } from "../shared/current-action.mjs";

export const DEFAULT_RUNTIME_PROJECT_SLUG = "demo-launch";

export function resolveRuntimeProjectSlug(value?: string): string {
  return value?.trim() || DEFAULT_RUNTIME_PROJECT_SLUG;
}

function isRuntimeState(value: unknown): value is RuntimeState {
  if (!value || typeof value !== "object") return false;
  const state = value as Omit<RuntimeState, "currentAction">;
  return typeof state.projectSlug === "string"
    && typeof state.frame === "string"
    && Array.isArray(state.sources)
    && Array.isArray(state.decisions)
    && Array.isArray(state.proposals)
    && Array.isArray(state.auditEvents);
}

export function parseRuntimeSnapshot(value: unknown): RuntimeState {
  if (!isRuntimeState(value)) {
    throw new Error("The cloud runtime returned an invalid snapshot.");
  }
  const state = value as Omit<RuntimeState, "currentAction">;
  const currentAction = ("currentAction" in value ? value.currentAction : undefined);

  if (currentAction !== undefined && !isCurrentAction(currentAction)) {
    throw new Error("The cloud runtime returned an invalid current action shape.");
  }

  return {
    ...state,
    currentAction: compileCurrentAction(state),
  };
}

export async function loadCloudRuntime(apiUrl: string, projectSlug: string): Promise<RuntimeState> {
  const url = new URL(apiUrl);
  url.searchParams.set("project", projectSlug);

  const response = await fetch(url);
  if (!response.ok) throw new Error(`Cloud runtime request failed (${response.status}).`);
  return parseRuntimeSnapshot(await response.json());
}
