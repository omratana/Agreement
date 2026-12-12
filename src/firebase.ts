import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { AgreementData, RequiredFieldKey } from './types/agreement';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
}

function clampStr(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.slice(0, maxLen);
}

function timestampToIso(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string' && val.trim() !== '') {
    return val;
  }
  return new Date().toISOString();
}

function sanitizeMutableAgreementFields(record: AgreementData) {
  return {
    payerName: clampStr(record.payerName, 200),
    payerGender: clampStr(record.payerGender, 40),
    payerAge: clampStr(record.payerAge, 20),
    payerIdNumber: clampStr(record.payerIdNumber, 80),
    payerPhone: clampStr(record.payerPhone, 60),
    village: clampStr(record.village, 160),
    commune: clampStr(record.commune, 160),
    district: clampStr(record.district, 160),
    province: clampStr(record.province, 160),
    relationship: clampStr(record.relationship, 80),
    patientName: clampStr(record.patientName, 200),
    patientGender: clampStr(record.patientGender, 40),
    patientAge: clampStr(record.patientAge, 20),
    nssfCardNumber: clampStr(record.nssfCardNumber, 100),
    patientPhone: clampStr(record.patientPhone, 60),
    department: clampStr(record.department, 200),
    coverageType: record.coverageType === 'equity' ? 'equity' : 'nssf',
    serviceName: clampStr(record.serviceName, 300),
    currencyUnit: record.currencyUnit === '$' ? '$' : 'រៀល',
    hospitalFee: clampStr(record.hospitalFee, 60),
    nssfFee: clampStr(record.nssfFee, 60),
    equityFee: clampStr(record.equityFee, 60),
    additionalFee: clampStr(record.additionalFee, 60),
    autoCalculateBalance: Boolean(record.autoCalculateBalance),
    agreementTime: clampStr(record.agreementTime, 30),
    agreementDay: clampStr(record.agreementDay, 20),
    agreementMonth: clampStr(record.agreementMonth, 40),
    agreementYear: clampStr(record.agreementYear, 20),
    printSignerNameUnderThumbprint: Boolean(record.printSignerNameUnderThumbprint),
  } as const;
}

function docToAgreement(raw: Record<string, unknown>, docId: string): AgreementData {
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : docId,
    ownerId: typeof raw.ownerId === 'string' ? raw.ownerId : undefined,
    createdAt: timestampToIso(raw.createdAt),
    updatedAt: timestampToIso(raw.updatedAt),
    payerName: clampStr(raw.payerName, 200),
    payerGender: clampStr(raw.payerGender, 40),
    payerAge: clampStr(raw.payerAge, 20),
    payerIdNumber: clampStr(raw.payerIdNumber, 80),
    payerPhone: clampStr(raw.payerPhone, 60),
    village: clampStr(raw.village, 160),
    commune: clampStr(raw.commune, 160),
    district: clampStr(raw.district, 160),
    province: clampStr(raw.province, 160),
    relationship: clampStr(raw.relationship, 80),
    patientName: clampStr(raw.patientName, 200),
    patientGender: clampStr(raw.patientGender, 40),
    patientAge: clampStr(raw.patientAge, 20),
    nssfCardNumber: clampStr(raw.nssfCardNumber, 100),
    patientPhone: clampStr(raw.patientPhone, 60),
    department: clampStr(raw.department, 200),
    coverageType: raw.coverageType === 'equity' ? 'equity' : 'nssf',
    serviceName: clampStr(raw.serviceName, 300),
    currencyUnit: raw.currencyUnit === '$' ? '$' : 'រៀល',
    hospitalFee: clampStr(raw.hospitalFee, 60),
    nssfFee: clampStr(raw.nssfFee, 60),
    equityFee: clampStr(raw.equityFee, 60),
    additionalFee: clampStr(raw.additionalFee, 60),
    autoCalculateBalance: raw.autoCalculateBalance !== false,
    agreementTime: clampStr(raw.agreementTime, 30),
    agreementDay: clampStr(raw.agreementDay, 20),
    agreementMonth: clampStr(raw.agreementMonth, 40),
    agreementYear: clampStr(raw.agreementYear, 20),
    printSignerNameUnderThumbprint: raw.printSignerNameUnderThumbprint !== false,
  };
}

const confirmedRemoteIds = new Set<string>();
const pendingAgreementWrites = new Map<string, Promise<void>>();

export function clearFirebaseSyncCache(): void {
  confirmedRemoteIds.clear();
}

function enqueueAgreementWrite(docId: string, task: () => Promise<void>): Promise<void> {
  const prev = pendingAgreementWrites.get(docId) ?? Promise.resolve();
  const next = prev.catch(() => undefined).then(task);
  const tracked = next.finally(() => {
    if (pendingAgreementWrites.get(docId) === tracked) {
      pendingAgreementWrites.delete(docId);
    }
  });
  pendingAgreementWrites.set(docId, tracked);
  return tracked;
}

export function subscribeToAgreements(
  userId: string,
  onData: (records: AgreementData[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = 'agreements';
  const q = query(collection(db, path), where('ownerId', '==', userId));
  return onSnapshot(
    q,
    (snapshot) => {
      confirmedRemoteIds.clear();
      const items = snapshot.docs
        .map((d) => {
          confirmedRemoteIds.add(d.id);
          return docToAgreement(d.data() as Record<string, unknown>, d.id);
        })
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function saveAgreementToFirestore(
  userId: string,
  record: AgreementData,
  existsRemotely: boolean
): Promise<void> {
  const docId = record.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128) || crypto.randomUUID();
  const path = `agreements/${docId}`;
  const docRef = doc(db, 'agreements', docId);
  const mutableFields = sanitizeMutableAgreementFields(record);

  return enqueueAgreementWrite(docId, async () => {
    const knownToExist = existsRemotely || confirmedRemoteIds.has(docId);
    if (knownToExist) {
      try {
        await updateDoc(docRef, {
          ...mutableFields,
          updatedAt: serverTimestamp(),
        });
        confirmedRemoteIds.add(docId);
        return;
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    } else {
      try {
        await setDoc(docRef, {
          id: docId,
          ownerId: userId,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          ...mutableFields,
        });
        confirmedRemoteIds.add(docId);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    }
  });
}

export async function deleteAgreementFromFirestore(agreementId: string): Promise<void> {
  const docId = agreementId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  if (!docId) return;
  const path = `agreements/${docId}`;
  return enqueueAgreementWrite(docId, async () => {
    try {
      await deleteDoc(doc(db, 'agreements', docId));
      confirmedRemoteIds.delete(docId);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  });
}

export interface RemoteUserSettings {
  departmentOptions: string[];
  serviceOptions: string[];
  requiredFields: RequiredFieldKey[];
}

export function subscribeToUserSettings(
  userId: string,
  onData: (settings: RemoteUserSettings | null) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `userSettings/${userId}`;
  return onSnapshot(
    doc(db, 'userSettings', userId),
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(null);
        return;
      }
      const data = snapshot.data() as Record<string, unknown>;
      onData({
        departmentOptions: Array.isArray(data.departmentOptions)
          ? data.departmentOptions.filter((x): x is string => typeof x === 'string')
          : [],
        serviceOptions: Array.isArray(data.serviceOptions)
          ? data.serviceOptions.filter((x): x is string => typeof x === 'string')
          : [],
        requiredFields: Array.isArray(data.requiredFields)
          ? data.requiredFields.filter((x): x is RequiredFieldKey => typeof x === 'string')
          : [],
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function saveUserSettingsToFirestore(
  userId: string,
  settings: RemoteUserSettings
): Promise<void> {
  const path = `userSettings/${userId}`;
  const docRef = doc(db, 'userSettings', userId);
  const payload = {
    departmentOptions: settings.departmentOptions.slice(0, 50).map((s) => clampStr(s, 200)),
    serviceOptions: settings.serviceOptions.slice(0, 50).map((s) => clampStr(s, 300)),
    requiredFields: settings.requiredFields.slice(0, 30).map((s) => clampStr(s, 60)),
  };

  try {
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      await updateDoc(docRef, {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        ownerId: userId,
        ...payload,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
