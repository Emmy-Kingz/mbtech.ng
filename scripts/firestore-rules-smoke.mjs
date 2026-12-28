import assert from 'node:assert/strict';
import {
  initializeApp,
  deleteApp,
} from 'firebase/app';
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  signInAnonymously,
  getAuth,
} from 'firebase/auth';
import {
  collection,
  connectFirestoreEmulator,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';

const projectId = 'demo-mbtech-rules';
const authHost = process.env.AUTH_EMULATOR_HOST || '127.0.0.1:9099';
const firestoreHost = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
const appId = 'mbtech-public-store';
const apps = [];
let checks = 0;

function pass(message) {
  checks += 1;
  console.log(`PASS ${message}`);
}

async function allowed(operation, message) {
  await operation;
  pass(message);
}

async function denied(operation, message) {
  await assert.rejects(operation, (error) => error?.code === 'permission-denied');
  pass(message);
}

// Create clients explicitly so the test is deterministic and uses emulator-only endpoints.
function client(name) {
  const app = initializeApp({
    apiKey: 'demo-api-key',
    authDomain: `${projectId}.firebaseapp.com`,
    projectId,
    appId: `1:123456789:web:${name}`,
  }, name);
  apps.push(app);
  const auth = getAuthForApp(app);
  connectAuthEmulator(auth, `http://${authHost}`, { disableWarnings: true });
  const db = getFirestore(app);
  connectFirestoreEmulator(db, ...firestoreHost.split(':').map((value, index) => index === 0 ? value : Number(value)));
  return { app, auth, db };
}

function getAuthForApp(app) {
  return getAuth(app);
}

async function seedDocument(path, fields) {
  const response = await fetch(
    `http://${firestoreHost}/v1/projects/${projectId}/databases/(default)/documents/${path}`,
    {
      method: 'PATCH',
      headers: {
        Authorization: 'Bearer owner',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ fields }),
    },
  );
  if (!response.ok) {
    throw new Error(`Could not seed emulator document ${path}: ${response.status} ${await response.text()}`);
  }
}

function orderPayload(userId, reference, status = 'Pending WhatsApp', paymentMethod = 'whatsapp') {
  return {
    type: 'store_order',
    userId,
    customerName: 'Test Customer',
    customerEmail: 'customer@example.com',
    customerPhone: '+2347084672771',
    address: '12 Example Street, Lagos',
    items: [{ id: 'rules-smoke-product', name: 'Test item', price: 2500, qty: 1 }],
    totalAmount: 2500,
    paymentMethod,
    status,
    transactionRef: reference,
    createdAt: serverTimestamp(),
  };
}

async function run() {
  const publicClient = client('public-client');
  const customerA = client('customer-a');
  const customerB = client('customer-b');
  const admin = client('admin-client');
  const superAdmin = client('superadmin-client');

  const products = collection(publicClient.db, 'artifacts', appId, 'public', 'data', 'mbtech_products');
  await allowed(getDoc(doc(products, 'missing-public-product')), 'signed-out visitors can read public catalog documents');
  await denied(
    setDoc(doc(products, 'public-write-attempt'), { name: 'Not allowed' }),
    'signed-out visitors cannot write catalog documents',
  );

  const ordersPath = ['artifacts', appId, 'public', 'data', 'mbtech_orders'];
  const publicOrderRef = doc(publicClient.db, ...ordersPath, 'MB-TESTA001');
  await allowed(
    setDoc(publicOrderRef, orderPayload('anonymous', 'MB-TESTA001')),
    'public visitors can create a schema-valid pending order',
  );
  await denied(
    setDoc(doc(publicClient.db, ...ordersPath, 'MB-TESTPAID1'), orderPayload('anonymous', 'MB-TESTPAID1', 'Paid', 'paystack')),
    'public visitors cannot create an order marked Paid',
  );

  const leads = collection(publicClient.db, 'artifacts', appId, 'public', 'data', 'mbtech_connect_leads');
  await allowed(
    setDoc(doc(leads, 'rules-smoke-request'), {
      type: 'request', name: 'Test Customer', phone: '+2347084672771',
      status: 'Pending', opportunity: 'Website enquiry', createdAt: serverTimestamp(),
    }),
    'valid public request leads can be created',
  );
  await allowed(
    setDoc(doc(leads, 'rules-smoke-contact'), {
      type: 'contact', name: 'Test Customer', email: 'customer@example.com',
      subject: 'Rules smoke test', message: 'This is a valid contact test message.',
      status: 'Pending', createdAt: serverTimestamp(),
    }),
    'valid public contact leads can be created with subject and message fields',
  );
  await denied(
    setDoc(doc(leads, 'rules-smoke-invalid'), {
      type: 'contact', name: 'X', email: 'bad', subject: 'x', message: 'short',
      createdAt: serverTimestamp(), unexpected: true,
    }),
    'invalid public lead payloads are rejected',
  );
  await denied(getDocs(leads), 'signed-out visitors cannot list private CRM leads');

  const customerACredential = await createUserWithEmailAndPassword(customerA.auth, 'customer-a@example.test', 'test-password-123');
  const customerBUid = (await createUserWithEmailAndPassword(customerB.auth, 'customer-b@example.test', 'test-password-123')).user.uid;
  const customerAUid = customerACredential.user.uid;
  const customerOrderRef = doc(customerA.db, ...ordersPath, 'MB-USER1001');
  await allowed(
    setDoc(customerOrderRef, orderPayload(customerAUid, 'MB-USER1001')),
    'signed-in customers can create an order owned by their UID',
  );
  await allowed(getDoc(customerOrderRef), 'customers can read their own orders');
  await denied(
    getDoc(doc(customerB.db, ...ordersPath, 'MB-USER1001')),
    'customers cannot read another customer order',
  );
  await denied(
    updateDoc(customerOrderRef, { status: 'Paid' }),
    'customers cannot change an order payment status',
  );

  const adminCredential = await createUserWithEmailAndPassword(admin.auth, 'admin@example.test', 'test-password-123');
  await seedDocument(`admins/${adminCredential.user.uid}`, { isAdmin: { booleanValue: true } });
  await allowed(
    setDoc(doc(admin.db, ...['artifacts', appId, 'public', 'data', 'mbtech_products'], 'admin-created-product'), { name: 'Admin product', price: 1000 }),
    'UID-rostered admins can manage public catalog documents',
  );
  await allowed(
    getDocs(collection(admin.db, 'artifacts', appId, 'public', 'data', 'mbtech_connect_leads')),
    'UID-rostered admins can list CRM leads',
  );
  await allowed(
    getDoc(doc(admin.db, 'artifacts', appId, 'public', 'data', 'mbtech_crm_notes', 'missing-note')),
    'UID-rostered admins can access internal CRM notes',
  );
  await denied(
    deleteDoc(customerOrderRef),
    'ordinary admins cannot delete orders reserved for super-admins',
  );

  const superAdminCredential = await createUserWithEmailAndPassword(superAdmin.auth, 'superadmin@example.test', 'test-password-123');
  await seedDocument(`superadmins/${superAdminCredential.user.uid}`, { isSuperAdmin: { booleanValue: true } });
  await allowed(
    deleteDoc(doc(superAdmin.db, ...ordersPath, 'MB-USER1001')),
    'super-admins can delete orders',
  );

  await denied(
    getDoc(doc(customerB.db, 'admins', customerAUid)),
    'users cannot inspect another user admin roster record',
  );

  pass('Firestore rules smoke suite completed against emulator-only project');
}

try {
  await run();
  console.log(`Firestore security checks: ${checks} passed.`);
} finally {
  await Promise.all(apps.map((app) => deleteApp(app)));
}
