export interface AtendimentoFeatureState {
  showSessionControls: boolean;
  canOpenClinicalModules: boolean;
  clinicalPatientId: string | null;
}

export interface PatientSelectionState {
  focusedPatientId: string | null;
  pendingPatientId: string | null;
}

export function isAtendimentoFeatureEnabled(value: string | undefined): boolean {
  return value === 'true';
}

export function getAtendimentoFeatureState(
  enabled: boolean,
  sessionPatientId: string | null,
  focusedPatientId: string | null
): AtendimentoFeatureState {
  return {
    showSessionControls: enabled,
    canOpenClinicalModules: !enabled || sessionPatientId !== null,
    clinicalPatientId: enabled ? sessionPatientId : focusedPatientId,
  };
}

export function resolvePatientSelection(
  enabled: boolean,
  sessionPatientId: string | null,
  focusedPatientId: string | null,
  pendingPatientId: string | null,
  requestedPatientId: string | null
): PatientSelectionState {
  if (!enabled) {
    return { focusedPatientId: requestedPatientId, pendingPatientId };
  }

  if (
    sessionPatientId !== null &&
    requestedPatientId !== null &&
    sessionPatientId !== requestedPatientId
  ) {
    return { focusedPatientId, pendingPatientId };
  }

  if (sessionPatientId !== null) {
    return { focusedPatientId: requestedPatientId, pendingPatientId };
  }

  return { focusedPatientId: null, pendingPatientId: requestedPatientId };
}
