import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getAtendimentoFeatureState,
  isAtendimentoFeatureEnabled,
  resolvePatientSelection,
} from '../src/lib/atendimentoFeature.ts';

test('atendimento feature flag defaults to disabled unless explicitly true', () => {
  assert.equal(isAtendimentoFeatureEnabled(undefined), false);
  assert.equal(isAtendimentoFeatureEnabled('false'), false);
  assert.equal(isAtendimentoFeatureEnabled('true'), true);
});

test('disabled feature preserves direct clinical access and focused patient selection', () => {
  assert.deepEqual(getAtendimentoFeatureState(false, null, 'patient-1'), {
    showSessionControls: false,
    canOpenClinicalModules: true,
    clinicalPatientId: 'patient-1',
  });
  assert.deepEqual(
    resolvePatientSelection(false, null, null, null, 'patient-1'),
    { focusedPatientId: 'patient-1', pendingPatientId: null }
  );
});

test('enabled feature keeps clinical modules closed until a session starts', () => {
  assert.deepEqual(getAtendimentoFeatureState(true, null, 'patient-1'), {
    showSessionControls: true,
    canOpenClinicalModules: false,
    clinicalPatientId: null,
  });
  assert.deepEqual(
    resolvePatientSelection(true, null, null, null, 'patient-1'),
    { focusedPatientId: null, pendingPatientId: 'patient-1' }
  );
});

test('enabled feature opens modules only for the active session patient', () => {
  assert.deepEqual(getAtendimentoFeatureState(true, 'patient-1', null), {
    showSessionControls: true,
    canOpenClinicalModules: true,
    clinicalPatientId: 'patient-1',
  });
  assert.deepEqual(
    resolvePatientSelection(true, 'patient-1', 'patient-1', null, 'patient-2'),
    { focusedPatientId: 'patient-1', pendingPatientId: null }
  );
});
