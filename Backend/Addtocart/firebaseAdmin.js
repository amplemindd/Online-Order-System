
import dotenv from "dotenv";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getMessaging } from "firebase-admin/messaging";

dotenv.config({ path: new URL("../.env", import.meta.url) });

const messagingInstances = {};

function createFirebaseMessaging(envKey, appName) {
    if (messagingInstances[appName]) {
        return messagingInstances[appName];
    }

    const credentialsJson = process.env[envKey];

    if (!credentialsJson) {
        throw new Error(`${envKey} is not configured.`);
    }

    const serviceAccount = JSON.parse(credentialsJson);

    if (serviceAccount.private_key) {
        serviceAccount.private_key =
            serviceAccount.private_key.replace(/\\n/g, "\n");
    }

    const existingApp = getApps().find(
        app => app.name === appName
    );

    const firebaseApp = existingApp || initializeApp(
        {
            credential: cert(serviceAccount),
        },
        appName
    );

    messagingInstances[appName] = getMessaging(firebaseApp);

    console.log(
        `Firebase Admin initialized: ${appName} (${serviceAccount.project_id})`
    );

    return messagingInstances[appName];
}

export function getCustomerFirebaseMessaging() {
    return createFirebaseMessaging(
        "CUSTOMER_FIREBASE_SERVICE_ACCOUNT_JSON",
        "customer-push"
    );
}

export function getRiderFirebaseMessaging() {
    return createFirebaseMessaging(
        "RIDER_FIREBASE_SERVICE_ACCOUNT_JSON",
        "rider-push"
    );
}
