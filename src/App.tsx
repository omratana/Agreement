import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Cloud,
  CloudOff,
  Eye,
  FilePlus2,
  FolderOpen,
  LogOut,
  Printer,
  RefreshCw,
  Save,
  Settings,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { AdminListsModal } from './components/AdminListsModal';
import { AgreementDocument } from './components/AgreementDocument';
import { AgreementForm } from './components/AgreementForm';
import { AgreementsHistoryView, type SyncStatus } from './components/AgreementsHistoryView';
import {
  auth,
  clearFirebaseSyncCache,
  deleteAgreementFromFirestore,
  saveAgreementToFirestore,
  saveUserSettingsToFirestore,
  signInWithGoogle,
  signOutFirebase,
  subscribeToAgreements,
  subscribeToUserSettings,
} from './firebase';
import {
  AgreementData,
  CONFIGURABLE_FORM_FIELDS,
  DEFAULT_REQUIRED_FIELDS,
  DEPARTMENT_OPTIONS,
  FormFieldConfig,
  RequiredFieldKey,
  SERVICE_OPTIONS,
} from './types/agreement';
import { createEmptyAgreement, getCurrentStamp } from './utils/khmer';

const STORAGE_KEY = 'sihanouk_hospital_agreements_v1';
const DEPT_OPTIONS_KEY = 'sihanouk_hospital_departments_v1';
const SERVICE_OPTIONS_KEY = 'sihanouk_hospital_services_v1';
const REQUIRED_FIELDS_KEY = 'sihanouk_hospital_required_fields_v1';
const AUTO_SYNC_KEY = 'sihanouk_hospital_autosync_v1';

function loadAutoSyncPreference(): boolean {
  try {
    return localStorage.getItem(AUTO_SYNC_KEY) !== 'false';
  } catch {
    return true;
  }
}

function getAgreementSyncSignature(rec: AgreementData): string {
  return JSON.stringify({
    payerName: rec.payerName,
    payerGender: rec.payerGender,
    payerAge: rec.payerAge,
    payerIdNumber: rec.payerIdNumber,
    payerPhone: rec.payerPhone,
    village: rec.village,
    commune: rec.commune,
    district: rec.district,
    province: rec.province,
    relationship: rec.relationship,
    patientName: rec.patientName,
    patientGender: rec.patientGender,
    patientAge: rec.patientAge,
    nssfCardNumber: rec.nssfCardNumber,
    patientPhone: rec.patientPhone,
    department: rec.department,
    coverageType: rec.coverageType,
    serviceName: rec.serviceName,
    currencyUnit: rec.currencyUnit,
    hospitalFee: rec.hospitalFee,
    nssfFee: rec.nssfFee,
    equityFee: rec.equityFee,
    additionalFee: rec.additionalFee,
    autoCalculateBalance: rec.autoCalculateBalance,
    agreementTime: rec.agreementTime,
    agreementDay: rec.agreementDay,
    agreementMonth: rec.agreementMonth,
    agreementYear: rec.agreementYear,
    printSignerNameUnderThumbprint: rec.printSignerNameUnderThumbprint,
  });
}

function hasMeaningfulAgreementContent(
  rec: AgreementData,
  savedList: AgreementData[],
  remoteIds: Set<string>
): boolean {
  if (remoteIds.has(rec.id) || savedList.some((r) => r.id === rec.id)) {
    return true;
  }
  return [
    rec.payerName,
    rec.payerIdNumber,
    rec.payerPhone,
    rec.patientName,
    rec.nssfCardNumber,
    rec.patientPhone,
    rec.department,
    rec.serviceName,
    rec.hospitalFee,
    rec.nssfFee,
    rec.equityFee,
    rec.additionalFee,
    rec.village,
    rec.commune,
    rec.district,
  ].some((val) => typeof val === 'string' && val.trim() !== '');
}

function loadStoredRecords(): AgreementData[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadStoredList(key: string, fallback: readonly string[]): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [...fallback];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.every((item) => typeof item === 'string')) {
      return parsed;
    }
    return [...fallback];
  } catch {
    return [...fallback];
  }
}

function loadStoredRequiredFields(): RequiredFieldKey[] {
  try {
    const raw = localStorage.getItem(REQUIRED_FIELDS_KEY);
    if (!raw) return [...DEFAULT_REQUIRED_FIELDS];
    const parsed = JSON.parse(raw);
    const validKeys = new Set<string>(CONFIGURABLE_FORM_FIELDS.map((f) => f.key));
    if (Array.isArray(parsed)) {
      return parsed.filter((k): k is RequiredFieldKey => typeof k === 'string' && validKeys.has(k));
    }
    return [...DEFAULT_REQUIRED_FIELDS];
  } catch {
    return [...DEFAULT_REQUIRED_FIELDS];
  }
}

export default function App() {
  const [agreement, setAgreement] = useState<AgreementData>(() => createEmptyAgreement());
  const [savedRecords, setSavedRecords] = useState<AgreementData[]>(() => loadStoredRecords());
  const [departmentOptions, setDepartmentOptions] = useState<string[]>(() =>
    loadStoredList(DEPT_OPTIONS_KEY, DEPARTMENT_OPTIONS)
  );
  const [serviceOptions, setServiceOptions] = useState<string[]>(() =>
    loadStoredList(SERVICE_OPTIONS_KEY, SERVICE_OPTIONS)
  );
  const [requiredFields, setRequiredFields] = useState<RequiredFieldKey[]>(() =>
    loadStoredRequiredFields()
  );
  const [attemptedValidation, setAttemptedValidation] = useState<boolean>(false);
  const [selfSyncEnabled, setSelfSyncEnabled] = useState<boolean>(false);
  const [activeView, setActiveView] = useState<'form' | 'history'>('form');
  const [printPreviewOpen, setPrintPreviewOpen] = useState<boolean>(false);
  const [adminModalOpen, setAdminModalOpen] = useState<boolean>(false);
  const [adminAuthenticated, setAdminAuthenticated] = useState<boolean>(false);
  const [highlightedFields, setHighlightedFields] = useState<Set<string>>(new Set());
  const [focusFieldRequest, setFocusFieldRequest] = useState<{
    fieldId: string;
    nonce: number;
  } | null>(null);
  const [saveToast, setSaveToast] = useState<string | null>(null);

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [firebaseBusy, setFirebaseBusy] = useState<boolean>(false);
  const [firebaseError, setFirebaseError] = useState<string | null>(null);
  const [autoSyncEnabled, setAutoSyncEnabled] = useState<boolean>(() => loadAutoSyncPreference());
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [syncBannerDismissed, setSyncBannerDismissed] = useState<boolean>(false);
  const isLoadedRecordRef = useRef<boolean>(false);
  const remoteRecordIdsRef = useRef<Set<string>>(new Set());
  const migratedUidRef = useRef<string | null>(null);
  const agreementRef = useRef<AgreementData>(agreement);
  agreementRef.current = agreement;
  const savedRecordsRef = useRef<AgreementData[]>(savedRecords);
  savedRecordsRef.current = savedRecords;
  const firebaseUserRef = useRef<User | null>(firebaseUser);
  firebaseUserRef.current = firebaseUser;
  const autoSyncEnabledRef = useRef<boolean>(autoSyncEnabled);
  autoSyncEnabledRef.current = autoSyncEnabled;
  const lastSyncedSignatureRef = useRef<{ id: string; sig: string }>({
    id: agreement.id,
    sig: getAgreementSyncSignature(agreement),
  });
  const autoSyncTimerRef = useRef<number | null>(null);
  const activeSyncCountRef = useRef<number>(0);

  // Responsive A4 Landscape preview scaling inside Print Preview modal
  const previewContainerRef = useRef<HTMLDivElement | null>(null);
  const [autoScale, setAutoScale] = useState<number>(0.85);
  const [manualZoom, setManualZoom] = useState<number | null>(null);
  const highlightTimeoutRef = useRef<number | null>(null);

  // Persist records and customizable lists to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedRecords));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedRecords]);

  useEffect(() => {
    try {
      localStorage.setItem(DEPT_OPTIONS_KEY, JSON.stringify(departmentOptions));
    } catch {
      // Ignore storage quota errors
    }
  }, [departmentOptions]);

  useEffect(() => {
    try {
      localStorage.setItem(SERVICE_OPTIONS_KEY, JSON.stringify(serviceOptions));
    } catch {
      // Ignore storage quota errors
    }
  }, [serviceOptions]);

  useEffect(() => {
    try {
      localStorage.setItem(REQUIRED_FIELDS_KEY, JSON.stringify(requiredFields));
    } catch {
      // Ignore storage quota errors
    }
  }, [requiredFields]);

  useEffect(() => {
    try {
      localStorage.setItem(AUTO_SYNC_KEY, String(autoSyncEnabled));
    } catch {
      // Ignore storage quota errors
    }
  }, [autoSyncEnabled]);

  // Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (!user) {
        remoteRecordIdsRef.current = new Set();
        migratedUidRef.current = null;
        clearFirebaseSyncCache();
        setSyncStatus('idle');
      } else {
        setSyncStatus((prev) => (prev === 'idle' ? 'synced' : prev));
      }
    });
    return () => unsub();
  }, []);

  // Firestore real-time listeners (only when authenticated)
  useEffect(() => {
    if (!authReady || !firebaseUser) return;

    const uid = firebaseUser.uid;
    const unsubAgreements = subscribeToAgreements(
      uid,
      (remoteRecords) => {
        setFirebaseError(null);
        const remoteMap = new Map(remoteRecords.map((r) => [r.id, r]));
        const remoteIds = new Set(remoteMap.keys());
        remoteRecordIdsRef.current = remoteIds;

        // One-time catch-up sync of local records (new or modified offline) on sign-in
        if (migratedUidRef.current !== uid) {
          migratedUidRef.current = uid;
          const localRecords = loadStoredRecords();
          const toUpload = localRecords.filter((localRec) => {
            const remoteRec = remoteMap.get(localRec.id);
            if (!remoteRec) return true;
            const localUpdated = new Date(localRec.updatedAt).getTime();
            const remoteUpdated = new Date(remoteRec.updatedAt).getTime();
            return (
              Number.isFinite(localUpdated) &&
              Number.isFinite(remoteUpdated) &&
              localUpdated - remoteUpdated > 2000
            );
          });
          if (toUpload.length > 0) {
            setSyncStatus('syncing');
            void Promise.all(
              toUpload.map((rec) =>
                saveAgreementToFirestore(uid, { ...rec, ownerId: uid }, remoteIds.has(rec.id))
              )
            )
              .then(() => {
                setLastSyncedAt(new Date());
                setSyncStatus('synced');
              })
              .catch((err) => {
                setSyncStatus('error');
                setFirebaseError(err instanceof Error ? err.message : String(err));
              });
          } else {
            setLastSyncedAt(new Date());
            setSyncStatus((prev) => (prev === 'syncing' || prev === 'pending' ? prev : 'synced'));
          }
        } else if (activeSyncCountRef.current === 0) {
          setLastSyncedAt(new Date());
          setSyncStatus((prev) => (prev === 'pending' ? prev : 'synced'));
        }

        setSavedRecords(remoteRecords);
      },
      (err) => {
        setSyncStatus('error');
        setFirebaseError(err.message);
      }
    );

    const unsubSettings = subscribeToUserSettings(
      uid,
      (remoteSettings) => {
        if (remoteSettings) {
          if (remoteSettings.departmentOptions.length > 0) {
            setDepartmentOptions(remoteSettings.departmentOptions);
          }
          if (remoteSettings.serviceOptions.length > 0) {
            setServiceOptions(remoteSettings.serviceOptions);
          }
          setRequiredFields(remoteSettings.requiredFields);
        } else {
          void saveUserSettingsToFirestore(uid, {
            departmentOptions: loadStoredList(DEPT_OPTIONS_KEY, DEPARTMENT_OPTIONS),
            serviceOptions: loadStoredList(SERVICE_OPTIONS_KEY, SERVICE_OPTIONS),
            requiredFields: loadStoredRequiredFields(),
          }).catch((err) => {
            setFirebaseError(err instanceof Error ? err.message : String(err));
          });
        }
      },
      (err) => {
        setFirebaseError(err.message);
      }
    );

    return () => {
      unsubAgreements();
      unsubSettings();
    };
  }, [authReady, firebaseUser]);

  const isEditingSavedRecord = useMemo(
    () => savedRecords.some((r) => r.id === agreement.id),
    [savedRecords, agreement.id]
  );

  const requiredFieldSet = useMemo(() => new Set<string>(requiredFields), [requiredFields]);

  const missingRequiredConfigs = useMemo<FormFieldConfig[]>(() => {
    if (requiredFields.length === 0) return [];
    const reqSet = new Set<RequiredFieldKey>(requiredFields);
    return CONFIGURABLE_FORM_FIELDS.filter((field) => {
      if (!reqSet.has(field.key)) return false;
      const val = agreement[field.key];
      return typeof val !== 'string' || val.trim() === '';
    });
  }, [agreement, requiredFields]);

  const errorFieldSet = useMemo<Set<string>>(() => {
    if (!attemptedValidation) return new Set();
    return new Set(missingRequiredConfigs.map((f) => f.key));
  }, [attemptedValidation, missingRequiredConfigs]);

  // Measure Print Preview pane size to keep A4 Landscape (297mm x 210mm) neatly fitted on screen
  useEffect(() => {
    if (!printPreviewOpen) return;
    const el = previewContainerRef.current;
    if (!el) return;

    const updateScale = () => {
      const availableWidth = el.clientWidth - 48;
      const availableHeight = el.clientHeight - 48;
      const a4LandscapeWidthPx = 1122.5; // 297mm at 96dpi
      const a4LandscapeHeightPx = 793.7; // 210mm at 96dpi
      const scaleW = availableWidth / a4LandscapeWidthPx;
      const scaleH = availableHeight / a4LandscapeHeightPx;
      const fitted = Math.min(1.05, Math.max(0.4, Math.min(scaleW, scaleH)));
      setAutoScale(Number(fitted.toFixed(3)));
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, [printPreviewOpen]);

  const effectiveScale = manualZoom ?? autoScale;

  const triggerHighlight = useCallback((fields: string[]) => {
    if (highlightTimeoutRef.current) {
      window.clearTimeout(highlightTimeoutRef.current);
    }
    setHighlightedFields(new Set(fields));
    highlightTimeoutRef.current = window.setTimeout(() => {
      setHighlightedFields(new Set());
    }, 3800);
  }, []);

  const handleToggleSelfSync = useCallback(
    (enabled: boolean) => {
      setSelfSyncEnabled(enabled);
      if (!enabled) return;

      const changed: string[] = ['relationship'];
      setAgreement((prev) => {
        const hasPatient = Boolean(
          prev.patientName || prev.patientGender || prev.patientAge || prev.patientPhone
        );
        const hasPayer = Boolean(
          prev.payerName || prev.payerGender || prev.payerAge || prev.payerPhone
        );

        const next: AgreementData = {
          ...prev,
          relationship: 'ខ្លួនឯង',
          updatedAt: new Date().toISOString(),
        };

        if (hasPatient && !hasPayer) {
          next.payerName = prev.patientName;
          next.payerGender = prev.patientGender;
          next.payerDob = prev.patientDob;
          next.payerAge = prev.patientAge;
          next.payerPhone = prev.patientPhone;
          changed.push('payerName', 'payerGender', 'payerAge', 'payerPhone');
        } else if (hasPayer && !hasPatient) {
          next.patientName = prev.payerName;
          next.patientGender = prev.payerGender;
          next.patientDob = prev.payerDob;
          next.patientAge = prev.payerAge;
          next.patientPhone = prev.payerPhone;
          changed.push('patientName', 'patientGender', 'patientAge', 'patientPhone');
        } else if (hasPatient && hasPayer) {
          // Fill any blank gaps on either side
          next.payerName = prev.payerName || prev.patientName;
          next.payerGender = prev.payerGender || prev.patientGender;
          next.payerDob = prev.payerDob || prev.patientDob;
          next.payerAge = prev.payerAge || prev.patientAge;
          next.payerPhone = prev.payerPhone || prev.patientPhone;
          next.patientName = prev.patientName || prev.payerName;
          next.patientGender = prev.patientGender || prev.payerGender;
          next.patientDob = prev.patientDob || prev.payerDob;
          next.patientAge = prev.patientAge || prev.payerAge;
          next.patientPhone = prev.patientPhone || prev.payerPhone;
        }
        return next;
      });
      triggerHighlight(changed);
    },
    [triggerHighlight]
  );

  const handleCopyPatientToPayer = useCallback(() => {
    setSelfSyncEnabled(true);
    setAgreement((prev) => ({
      ...prev,
      relationship: 'ខ្លួនឯង',
      payerName: prev.patientName || prev.payerName,
      payerGender: prev.patientGender || prev.payerGender,
      payerDob: prev.patientDob || prev.payerDob,
      payerAge: prev.patientAge || prev.payerAge,
      payerPhone: prev.patientPhone || prev.payerPhone,
      updatedAt: new Date().toISOString(),
    }));
    triggerHighlight(['relationship', 'payerName', 'payerGender', 'payerAge', 'payerPhone']);
  }, [triggerHighlight]);

  const handleCopyPayerToPatient = useCallback(() => {
    setSelfSyncEnabled(true);
    setAgreement((prev) => ({
      ...prev,
      relationship: 'ខ្លួនឯង',
      patientName: prev.payerName || prev.patientName,
      patientGender: prev.payerGender || prev.patientGender,
      patientDob: prev.payerDob || prev.patientDob,
      patientAge: prev.payerAge || prev.patientAge,
      patientPhone: prev.payerPhone || prev.patientPhone,
      updatedAt: new Date().toISOString(),
    }));
    triggerHighlight(['relationship', 'patientName', 'patientGender', 'patientAge', 'patientPhone']);
  }, [triggerHighlight]);

  const persistSettingsCloud = useCallback(
    (nextDept: string[], nextSrv: string[], nextReq: RequiredFieldKey[]) => {
      if (!firebaseUser || !autoSyncEnabledRef.current) return;
      setSyncStatus('syncing');
      void saveUserSettingsToFirestore(firebaseUser.uid, {
        departmentOptions: nextDept,
        serviceOptions: nextSrv,
        requiredFields: nextReq,
      })
        .then(() => {
          setLastSyncedAt(new Date());
          setSyncStatus('synced');
        })
        .catch((err) => {
          setSyncStatus('error');
          setFirebaseError(err instanceof Error ? err.message : String(err));
        });
    },
    [firebaseUser]
  );

  const handleUpdateDepartmentOptions = useCallback(
    (nextOptions: string[], renamed?: { from: string; to: string }) => {
      setDepartmentOptions(nextOptions);
      persistSettingsCloud(nextOptions, serviceOptions, requiredFields);
      if (renamed) {
        setAgreement((prev) =>
          prev.department === renamed.from
            ? { ...prev, department: renamed.to, updatedAt: new Date().toISOString() }
            : prev
        );
      }
    },
    [persistSettingsCloud, serviceOptions, requiredFields]
  );

  const handleResetDepartmentOptions = useCallback(() => {
    const defaults = [...DEPARTMENT_OPTIONS];
    setDepartmentOptions(defaults);
    persistSettingsCloud(defaults, serviceOptions, requiredFields);
  }, [persistSettingsCloud, serviceOptions, requiredFields]);

  const handleUpdateServiceOptions = useCallback(
    (nextOptions: string[], renamed?: { from: string; to: string }) => {
      setServiceOptions(nextOptions);
      persistSettingsCloud(departmentOptions, nextOptions, requiredFields);
      if (renamed) {
        setAgreement((prev) =>
          prev.serviceName === renamed.from
            ? { ...prev, serviceName: renamed.to, updatedAt: new Date().toISOString() }
            : prev
        );
      }
    },
    [persistSettingsCloud, departmentOptions, requiredFields]
  );

  const handleResetServiceOptions = useCallback(() => {
    const defaults = [...SERVICE_OPTIONS];
    setServiceOptions(defaults);
    persistSettingsCloud(departmentOptions, defaults, requiredFields);
  }, [persistSettingsCloud, departmentOptions, requiredFields]);

  const validateBeforeAction = useCallback(
    (candidate: AgreementData): boolean => {
      if (requiredFields.length === 0) {
        setAttemptedValidation(false);
        return true;
      }
      const reqSet = new Set<RequiredFieldKey>(requiredFields);
      const missing = CONFIGURABLE_FORM_FIELDS.filter((field) => {
        if (!reqSet.has(field.key)) return false;
        const val = candidate[field.key];
        return typeof val !== 'string' || val.trim() === '';
      });
      if (missing.length > 0) {
        setAttemptedValidation(true);
        setFocusFieldRequest({ fieldId: missing[0].key, nonce: Date.now() });
        return false;
      }
      setAttemptedValidation(false);
      return true;
    },
    [requiredFields]
  );

  const resetSyncBaseline = useCallback((rec: AgreementData) => {
    if (autoSyncTimerRef.current !== null) {
      window.clearTimeout(autoSyncTimerRef.current);
      autoSyncTimerRef.current = null;
    }
    lastSyncedSignatureRef.current = {
      id: rec.id,
      sig: getAgreementSyncSignature(rec),
    };
  }, []);

  const syncRecordInBackground = useCallback(async (candidate: AgreementData) => {
    if (
      !hasMeaningfulAgreementContent(
        candidate,
        savedRecordsRef.current,
        remoteRecordIdsRef.current
      )
    ) {
      return;
    }

    const sig = getAgreementSyncSignature(candidate);
    const activeUser = firebaseUserRef.current;
    const normalized: AgreementData = {
      ...candidate,
      ownerId: activeUser?.uid ?? candidate.ownerId,
      updatedAt: new Date().toISOString(),
    };

    lastSyncedSignatureRef.current = { id: normalized.id, sig };
    setSavedRecords((prev) => {
      const exists = prev.some((r) => r.id === normalized.id);
      return exists
        ? prev.map((r) => (r.id === normalized.id ? normalized : r))
        : [normalized, ...prev];
    });

    if (!activeUser || !autoSyncEnabledRef.current) return;

    activeSyncCountRef.current += 1;
    setSyncStatus('syncing');
    setFirebaseError(null);
    try {
      const existsRemotely = remoteRecordIdsRef.current.has(normalized.id);
      await saveAgreementToFirestore(activeUser.uid, normalized, existsRemotely);
      remoteRecordIdsRef.current.add(normalized.id);
      setLastSyncedAt(new Date());

      const latestSig = getAgreementSyncSignature(agreementRef.current);
      const stillDirty =
        agreementRef.current.id === normalized.id && latestSig !== sig;
      setSyncStatus(stillDirty ? 'pending' : 'synced');
    } catch (err) {
      setSyncStatus('error');
      setFirebaseError(err instanceof Error ? err.message : String(err));
    } finally {
      activeSyncCountRef.current = Math.max(0, activeSyncCountRef.current - 1);
    }
  }, []);

  const flushPendingAutoSync = useCallback(
    (overrideRecord?: AgreementData) => {
      if (autoSyncTimerRef.current !== null) {
        window.clearTimeout(autoSyncTimerRef.current);
        autoSyncTimerRef.current = null;
      }
      const target = overrideRecord ?? agreementRef.current;
      const targetSig = getAgreementSyncSignature(target);
      const isDirty =
        lastSyncedSignatureRef.current.id !== target.id ||
        lastSyncedSignatureRef.current.sig !== targetSig;
      if (
        isDirty &&
        hasMeaningfulAgreementContent(
          target,
          savedRecordsRef.current,
          remoteRecordIdsRef.current
        )
      ) {
        void syncRecordInBackground(target);
      }
    },
    [syncRecordInBackground]
  );

  // Automatic debounced sync on every meaningful edit
  useEffect(() => {
    const currentSig = getAgreementSyncSignature(agreement);
    const hasMeaning = hasMeaningfulAgreementContent(
      agreement,
      savedRecordsRef.current,
      remoteRecordIdsRef.current
    );

    if (!hasMeaning) {
      return;
    }

    const isDirty =
      lastSyncedSignatureRef.current.id !== agreement.id ||
      lastSyncedSignatureRef.current.sig !== currentSig;

    if (!isDirty) {
      return;
    }

    if (authReady && firebaseUser && autoSyncEnabled) {
      setSyncStatus((prev) => (prev === 'syncing' ? prev : 'pending'));
    }

    if (autoSyncTimerRef.current !== null) {
      window.clearTimeout(autoSyncTimerRef.current);
    }
    autoSyncTimerRef.current = window.setTimeout(() => {
      autoSyncTimerRef.current = null;
      void syncRecordInBackground(agreementRef.current);
    }, 900);

    return () => {
      if (autoSyncTimerRef.current !== null) {
        window.clearTimeout(autoSyncTimerRef.current);
        autoSyncTimerRef.current = null;
      }
    };
  }, [agreement, authReady, firebaseUser, autoSyncEnabled, syncRecordInBackground]);

  // Flush pending auto-sync when switching tabs or minimizing window
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushPendingAutoSync();
      }
    };
    const handleBeforeUnload = () => {
      flushPendingAutoSync();
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [flushPendingAutoSync]);

  // Sync active unsaved buffer & local settings immediately when Auto-Sync is enabled or user signs in
  useEffect(() => {
    if (!authReady || !firebaseUser || !autoSyncEnabled) return;
    const current = agreementRef.current;
    const currentSig = getAgreementSyncSignature(current);
    const isDirty =
      lastSyncedSignatureRef.current.id !== current.id ||
      lastSyncedSignatureRef.current.sig !== currentSig ||
      !remoteRecordIdsRef.current.has(current.id);
    if (
      isDirty &&
      hasMeaningfulAgreementContent(
        current,
        savedRecordsRef.current,
        remoteRecordIdsRef.current
      )
    ) {
      void syncRecordInBackground(current);
    }
  }, [authReady, firebaseUser, autoSyncEnabled, syncRecordInBackground]);

  const handleToggleAutoSync = useCallback(() => {
    setAutoSyncEnabled((prev) => {
      const next = !prev;
      if (!next) {
        if (autoSyncTimerRef.current !== null) {
          window.clearTimeout(autoSyncTimerRef.current);
          autoSyncTimerRef.current = null;
        }
        setSyncStatus('idle');
      } else {
        setSyncStatus(firebaseUserRef.current ? 'synced' : 'idle');
      }
      return next;
    });
  }, []);

  const handleConnectFirebase = async () => {
    setFirebaseBusy(true);
    setFirebaseError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.includes('popup-closed-by-user') && !msg.includes('cancelled-popup-request')) {
        setFirebaseError(msg);
      }
    } finally {
      setFirebaseBusy(false);
    }
  };

  const handleDisconnectFirebase = async () => {
    flushPendingAutoSync();
    setFirebaseBusy(true);
    try {
      await signOutFirebase();
    } finally {
      setFirebaseBusy(false);
    }
  };

  const handleSaveRecord = useCallback(
    async (recordToSave: AgreementData = agreement) => {
      if (!validateBeforeAction(recordToSave)) return;
      if (autoSyncTimerRef.current !== null) {
        window.clearTimeout(autoSyncTimerRef.current);
        autoSyncTimerRef.current = null;
      }
      const nowIso = new Date().toISOString();
      const normalized: AgreementData = {
        ...recordToSave,
        ownerId: firebaseUser?.uid ?? recordToSave.ownerId,
        updatedAt: nowIso,
      };
      lastSyncedSignatureRef.current = {
        id: normalized.id,
        sig: getAgreementSyncSignature(normalized),
      };
      setAgreement(normalized);
      setSavedRecords((prev) => {
        const exists = prev.some((r) => r.id === normalized.id);
        if (exists) {
          return prev.map((r) => (r.id === normalized.id ? normalized : r));
        }
        return [normalized, ...prev];
      });

      if (firebaseUser) {
        setFirebaseBusy(true);
        setSyncStatus('syncing');
        setFirebaseError(null);
        try {
          const existsRemotely = remoteRecordIdsRef.current.has(normalized.id);
          await saveAgreementToFirestore(firebaseUser.uid, normalized, existsRemotely);
          remoteRecordIdsRef.current.add(normalized.id);
          setLastSyncedAt(new Date());
          setSyncStatus('synced');
          setSaveToast('Synced to Firebase');
        } catch (err) {
          setSyncStatus('error');
          setFirebaseError(err instanceof Error ? err.message : String(err));
          setSaveToast('Saved Locally');
        } finally {
          setFirebaseBusy(false);
        }
      } else {
        setSaveToast('Saved Locally');
      }
      window.setTimeout(() => setSaveToast(null), 2400);
    },
    [agreement, firebaseUser, validateBeforeAction]
  );

  const handleNewForm = () => {
    flushPendingAutoSync();
    isLoadedRecordRef.current = false;
    const fresh = createEmptyAgreement();
    resetSyncBaseline(fresh);
    setAgreement(fresh);
    setSelfSyncEnabled(false);
    setAttemptedValidation(false);
    setHighlightedFields(new Set());
    setActiveView('form');
  };

  const handleOpenPrintPreview = () => {
    let candidate = agreement;
    if (!isLoadedRecordRef.current) {
      const stamp = getCurrentStamp(false);
      candidate = {
        ...agreement,
        ...stamp,
      };
      setAgreement(candidate);
    }
    if (!validateBeforeAction(candidate)) return;
    // Ensure printed record is automatically synced to History & Firebase
    if (autoSyncEnabledRef.current || !firebaseUserRef.current) {
      void syncRecordInBackground(candidate);
    }
    setManualZoom(null);
    setPrintPreviewOpen(true);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleEditRecord = (rec: AgreementData) => {
    if (rec.id !== agreementRef.current.id) {
      flushPendingAutoSync();
    }
    isLoadedRecordRef.current = true;
    resetSyncBaseline(rec);
    setAgreement(rec);
    setSelfSyncEnabled(rec.relationship === 'ខ្លួនឯង');
    setAttemptedValidation(false);
    setHighlightedFields(new Set());
    setActiveView('form');
  };

  const handlePrintSavedRecord = (rec: AgreementData) => {
    if (rec.id !== agreementRef.current.id) {
      flushPendingAutoSync();
    }
    isLoadedRecordRef.current = true;
    resetSyncBaseline(rec);
    setAgreement(rec);
    setSelfSyncEnabled(rec.relationship === 'ខ្លួនឯង');
    setAttemptedValidation(false);
    setManualZoom(null);
    setPrintPreviewOpen(true);
  };

  const handleDuplicateRecord = (rec: AgreementData) => {
    flushPendingAutoSync();
    isLoadedRecordRef.current = false;
    const nowIso = new Date().toISOString();
    const stamp = getCurrentStamp(false);
    const duplicated: AgreementData = {
      ...rec,
      id: crypto.randomUUID(),
      createdAt: nowIso,
      updatedAt: nowIso,
      ...stamp,
    };
    resetSyncBaseline(duplicated);
    setAgreement(duplicated);
    setSelfSyncEnabled(rec.relationship === 'ខ្លួនឯង');
    setAttemptedValidation(false);
    setActiveView('form');
  };

  const handleDeleteRecord = async (id: string) => {
    setSavedRecords((prev) => prev.filter((r) => r.id !== id));
    if (agreement.id === id) {
      isLoadedRecordRef.current = false;
      const fresh = createEmptyAgreement();
      resetSyncBaseline(fresh);
      setAgreement(fresh);
      setSelfSyncEnabled(false);
      setAttemptedValidation(false);
    }
    if (firebaseUser && remoteRecordIdsRef.current.has(id)) {
      setSyncStatus('syncing');
      try {
        await deleteAgreementFromFirestore(id);
        remoteRecordIdsRef.current.delete(id);
        setLastSyncedAt(new Date());
        setSyncStatus('synced');
      } catch (err) {
        setSyncStatus('error');
        setFirebaseError(err instanceof Error ? err.message : String(err));
      }
    }
  };

  const handleDocumentFieldClick = (fieldId: string) => {
    setPrintPreviewOpen(false);
    setActiveView('form');
    window.setTimeout(() => {
      setFocusFieldRequest({ fieldId, nonce: Date.now() });
    }, 60);
  };

  return (
    <div className="min-h-screen bg-[#f4f6f9] text-slate-900 flex flex-col">
      <header className="no-print sticky top-0 z-30 bg-white border-b border-slate-200 px-4 lg:px-6 h-14 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="text-sm sm:text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            Sihanouk Referral Hospital
          </div>

          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => setActiveView('form')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all whitespace-nowrap shrink-0 ${
                activeView === 'form'
                  ? 'bg-white text-sky-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ទម្រង់បំពេញព័ត៌មាន
            </button>
            <button
              type="button"
              onClick={() => {
                flushPendingAutoSync();
                setActiveView('history');
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                activeView === 'history'
                  ? 'bg-white text-sky-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>ស្វែងរកកំណត់ត្រា ({savedRecords.length})</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {firebaseUser ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  if (syncStatus === 'error') {
                    void syncRecordInBackground(agreementRef.current);
                  } else {
                    handleToggleAutoSync();
                  }
                }}
                className={`px-2.5 py-1.5 text-xs font-medium border rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                  !autoSyncEnabled
                    ? 'bg-slate-50 border-slate-300 text-slate-600 hover:bg-slate-100'
                    : syncStatus === 'error'
                      ? 'bg-red-50 border-red-200 text-red-700 hover:bg-red-100'
                      : syncStatus === 'syncing' || syncStatus === 'pending'
                        ? 'bg-sky-50 border-sky-200 text-sky-800'
                        : 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                }`}
                title={
                  !autoSyncEnabled
                    ? 'Auto-Sync ត្រូវបានបិទ — ចុចដើម្បីបើកវិញ'
                    : lastSyncedAt
                      ? `Auto-Sync បើក • Sync ចុងក្រោយ៖ ${lastSyncedAt.toLocaleTimeString()} (ចុចដើម្បីបិទ/បើក)`
                      : 'Auto-Sync ទៅ Firebase កំពុងដំណើរការ'
                }
              >
                {!autoSyncEnabled ? (
                  <>
                    <CloudOff className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span className="hidden sm:inline">Auto-Sync បិទ</span>
                  </>
                ) : syncStatus === 'error' ? (
                  <>
                    <AlertCircle className="w-3.5 h-3.5 text-red-600 shrink-0" />
                    <span className="hidden sm:inline">Sync ម្តងទៀត</span>
                  </>
                ) : syncStatus === 'syncing' ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 text-sky-600 animate-spin shrink-0" />
                    <span className="hidden sm:inline">កំពុង Sync...</span>
                  </>
                ) : syncStatus === 'pending' ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                    <span className="hidden sm:inline">រង់ចាំ Sync...</span>
                  </>
                ) : (
                  <>
                    <Cloud className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span className="hidden sm:inline">Auto-Sync ✓</span>
                  </>
                )}
              </button>

              <div className="hidden xl:flex items-center gap-1.5 px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 text-slate-700 rounded-md">
                <span className="max-w-[120px] truncate font-medium">
                  {firebaseUser.displayName || firebaseUser.email || 'Firebase'}
                </span>
                <button
                  type="button"
                  onClick={handleDisconnectFirebase}
                  disabled={firebaseBusy}
                  className="p-0.5 text-slate-500 hover:text-red-700 rounded transition-colors"
                  title="Sign out from Firebase"
                >
                  <LogOut className="w-3 h-3" />
                </button>
              </div>
              <button
                type="button"
                onClick={handleDisconnectFirebase}
                disabled={firebaseBusy}
                className="xl:hidden p-1.5 text-slate-500 hover:text-red-700 bg-white border border-slate-300 rounded-md transition-colors"
                title={`Sign out (${firebaseUser.email || 'Firebase'})`}
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleConnectFirebase}
              disabled={firebaseBusy}
              className="px-2.5 py-1.5 text-xs font-medium text-sky-800 bg-sky-50 border border-sky-200 hover:bg-sky-100 rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
              title="ភ្ជាប់គណនី Google ដើម្បីបើក Auto-Sync ទៅ Firebase"
            >
              <CloudOff className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">ភ្ជាប់ Auto-Sync</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setAdminModalOpen(true)}
            className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md flex items-center gap-1 whitespace-nowrap shrink-0"
            title="កំណត់បញ្ជី (Admin)"
          >
            <Settings className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Admin</span>
          </button>
          {activeView === 'form' && (
            <>
              <button
                type="button"
                onClick={handleNewForm}
                className="hidden sm:flex px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                <span>New Agreement</span>
              </button>
              <button
                type="button"
                onClick={() => void handleSaveRecord()}
                disabled={firebaseBusy}
                className="hidden sm:flex px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                {saveToast ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-700">{saveToast}</span>
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5" />
                    <span>Save</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleOpenPrintPreview}
                className="px-3 py-1.5 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Eye className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Print Preview</span>
              </button>
            </>
          )}
        </div>
      </header>

      {firebaseError && (
        <div className="no-print bg-red-50 border-b border-red-200 px-4 lg:px-6 py-2 flex items-center justify-between gap-3 text-xs text-red-800">
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span className="truncate">Firebase: {firebaseError}</span>
          </div>
          <button
            type="button"
            onClick={() => setFirebaseError(null)}
            className="p-1 text-red-500 hover:text-red-800 rounded shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {authReady && !firebaseUser && !syncBannerDismissed && (
        <div className="no-print bg-sky-50 border-b border-sky-200 px-4 lg:px-6 py-2 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-sky-900 min-w-0">
            <Cloud className="w-4 h-4 text-sky-700 shrink-0" />
            <span>
              ទិន្នន័យត្រូវបានរក្សាទុកស្វ័យប្រវត្តិក្នុងម៉ាស៊ីន — ភ្ជាប់គណនី Google ម្តង ដើម្បីបើក{' '}
              <strong className="font-semibold">Auto-Sync ទៅ Firebase Cloud</strong>។
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleConnectFirebase}
              disabled={firebaseBusy}
              className="px-3 py-1 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-md transition-colors whitespace-nowrap"
            >
              ភ្ជាប់ Google Auto-Sync
            </button>
            <button
              type="button"
              onClick={() => setSyncBannerDismissed(true)}
              className="p-1 text-sky-600 hover:text-sky-900 rounded"
              title="បិទការជូនដំណឹង"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {activeView === 'history' ? (
        <main className="no-print flex-1 max-w-7xl w-full mx-auto px-4 lg:px-6 py-6">
          <AgreementsHistoryView
            records={savedRecords}
            currentId={agreement.id}
            storageMode={firebaseUser ? 'firebase' : 'local'}
            firebaseEmail={firebaseUser?.email}
            autoSyncEnabled={autoSyncEnabled}
            syncStatus={syncStatus}
            lastSyncedAt={lastSyncedAt}
            onConnectFirebase={handleConnectFirebase}
            onCreateNew={handleNewForm}
            onEditRecord={handleEditRecord}
            onPrintRecord={handlePrintSavedRecord}
            onDuplicateRecord={handleDuplicateRecord}
            onDeleteRecord={(id) => void handleDeleteRecord(id)}
          />
        </main>
      ) : (
        <main className="no-print flex-1 max-w-4xl w-full mx-auto px-4 lg:px-6 py-6 space-y-5">

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-bold text-slate-900 tracking-tight">
                  កិច្ចព្រមព្រៀងបង់សេវាបន្ថែម — ទម្រង់បំពេញព័ត៌មាន
                </h1>
                {isEditingSavedRecord && (
                  <span className="px-2 py-0.5 text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded">
                    កំពុងកែប្រែកំណត់ត្រា
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">
                បំពេញ ឬជ្រើសរើសទិន្នន័យដោយផ្ទាល់ រួចចុច «Print Preview» ដើម្បីពិនិត្យ និងបោះពុម្ពជាទម្រង់ A4 ដើម។
              </p>
            </div>
            <div className="flex items-center gap-2">
              {savedRecords.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    flushPendingAutoSync();
                    setActiveView('history');
                  }}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>បញ្ជីកំណត់ត្រា ({savedRecords.length})</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleNewForm}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                Clear / New
              </button>
            </div>
          </div>

          {attemptedValidation && missingRequiredConfigs.length > 0 && (
            <div
              role="alert"
              className="bg-red-50 border border-red-300 rounded-lg px-4 py-3 flex items-start justify-between gap-3"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <div className="space-y-1.5 min-w-0">
                  <div className="text-xs font-semibold text-red-900">
                    សូមបំពេញប្រអប់ចាំបាច់ (*) ខាងក្រោមជាមុនសិន ({missingRequiredConfigs.length})៖
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {missingRequiredConfigs.map((f) => (
                      <button
                        key={f.key}
                        type="button"
                        onClick={() =>
                          setFocusFieldRequest({ fieldId: f.key, nonce: Date.now() })
                        }
                        className="px-2 py-0.5 text-[11px] font-medium text-red-800 bg-white border border-red-200 hover:bg-red-100 rounded transition-colors"
                      >
                        {f.labelKh}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAttemptedValidation(false)}
                className="p-1 text-red-500 hover:text-red-800 rounded"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <AgreementForm
            data={agreement}
            onChange={setAgreement}
            highlightedFields={highlightedFields}
            requiredFields={requiredFieldSet}
            errorFields={errorFieldSet}
            focusFieldRequest={focusFieldRequest}
            departmentOptions={departmentOptions}
            serviceOptions={serviceOptions}
            selfSyncEnabled={selfSyncEnabled}
            onToggleSelfSync={handleToggleSelfSync}
            onCopyPatientToPayer={handleCopyPatientToPayer}
            onCopyPayerToPatient={handleCopyPayerToPatient}
          />

          {/* Bottom Form Action Bar */}
          <div className="bg-white border border-slate-200 rounded-lg px-5 py-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-slate-500">
              ពិនិត្យទិន្នន័យរួចរាល់ហើយ? ចុច Print Preview ដើម្បីមើលទម្រង់ A4 និងបោះពុម្ព។
            </span>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => handleSaveRecord()}
                className="px-4 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Data</span>
              </button>
              <button
                type="button"
                onClick={handleOpenPrintPreview}
                className="px-4 py-2 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Print Preview (មើលមុនបោះពុម្ព)</span>
              </button>
            </div>
          </div>
        </main>
      )}

      {/* Agreement A4 Landscape Print Preview Modal & Print Surface */}
      <div
        className={
          printPreviewOpen
            ? 'fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-[1px] flex flex-col print:static print:block print:bg-white'
            : 'hidden print:block'
        }
        role={printPreviewOpen ? 'dialog' : undefined}
        aria-label={printPreviewOpen ? 'Print Preview' : undefined}
      >
        {printPreviewOpen && (
          <div className="no-print bg-white border-b border-slate-200 px-4 lg:px-6 h-14 flex items-center justify-between gap-4 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <h2 className="text-sm font-bold text-slate-900 truncate">
                Print Preview — កិច្ចព្រមព្រៀងបង់សេវាបន្ថែម (A4 Landscape • ២ ច្បាប់ A5)
              </h2>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="hidden sm:flex items-center gap-1 bg-slate-100 border border-slate-200 rounded-md px-1.5 py-1">
                <button
                  type="button"
                  onClick={() =>
                    setManualZoom((z) =>
                      Math.max(0.4, Number(((z ?? autoScale) - 0.1).toFixed(2)))
                    )
                  }
                  className="p-1 text-slate-600 hover:text-slate-900 rounded transition-colors"
                  title="Zoom out"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setManualZoom(null)}
                  className="px-2 py-0.5 text-xs font-mono-tabular text-slate-700 hover:bg-white rounded transition-colors"
                  title="Fit screen"
                >
                  {Math.round(effectiveScale * 100)}%
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setManualZoom((z) =>
                      Math.min(1.25, Number(((z ?? autoScale) + 0.1).toFixed(2)))
                    )
                  }
                  className="p-1 text-slate-600 hover:text-slate-900 rounded transition-colors"
                  title="Zoom in"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => void handleSaveRecord()}
                className="px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save</span>
              </button>

              <button
                type="button"
                onClick={handlePrint}
                className="px-4 py-2 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print A4 Landscape (២ ច្បាប់ A5)</span>
              </button>

              <button
                type="button"
                onClick={() => setPrintPreviewOpen(false)}
                className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors flex items-center gap-1 whitespace-nowrap"
              >
                <X className="w-3.5 h-3.5" />
                <span>Close</span>
              </button>
            </div>
          </div>
        )}

        <div
          ref={previewContainerRef}
          className="flex-1 overflow-auto p-4 sm:p-6 flex justify-center items-start print:p-0 print:overflow-visible print:block"
        >
          <div
            className="print-only-root origin-top shadow-[0_8px_32px_rgba(15,23,42,0.35)] print:shadow-none"
            style={
              printPreviewOpen
                ? {
                    width: `calc(297mm * ${effectiveScale})`,
                    height: `calc(210mm * ${effectiveScale})`,
                  }
                : undefined
            }
          >
            <div
              className="origin-top-left print:transform-none!"
              style={
                printPreviewOpen
                  ? {
                      width: '297mm',
                      height: '210mm',
                      transform: `scale(${effectiveScale})`,
                    }
                  : {
                      width: '297mm',
                      height: '210mm',
                    }
              }
            >
              <AgreementDocument
                data={agreement}
                onFieldClick={handleDocumentFieldClick}
              />
            </div>
          </div>
        </div>
      </div>

      <AdminListsModal
        isOpen={adminModalOpen}
        onClose={() => setAdminModalOpen(false)}
        isAuthenticated={adminAuthenticated}
        onAuthenticated={() => setAdminAuthenticated(true)}
        onLogout={() => setAdminAuthenticated(false)}
        departmentOptions={departmentOptions}
        onUpdateDepartmentOptions={handleUpdateDepartmentOptions}
        onResetDepartmentOptions={handleResetDepartmentOptions}
        serviceOptions={serviceOptions}
        onUpdateServiceOptions={handleUpdateServiceOptions}
        onResetServiceOptions={handleResetServiceOptions}
        requiredFields={requiredFields}
        onUpdateRequiredFields={(next) => {
          setRequiredFields(next);
          setAttemptedValidation(false);
          persistSettingsCloud(departmentOptions, serviceOptions, next);
        }}
      />
    </div>
  );
}
