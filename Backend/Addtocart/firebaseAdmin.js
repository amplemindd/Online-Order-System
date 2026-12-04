import dotenv from "dotenv";
import fs from "fs";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getMessaging } from "firebase-admin/messaging";

dotenv.config({ path: new URL("../.env", import.meta.url) });

let messagingInstance = null;

export function getFirebaseMessaging() {
    if (messagingInstance) {
        return messagingInstance;
    }

    let serviceAccount;

    // Render: read credentials from a secure environment variable.
    if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
        serviceAccount = JSON.parse(
            process.env.FIREBASE_SERVICE_ACCOUNT_JSON
        );

        if (serviceAccount.private_key) {
            serviceAccount.private_key =
                serviceAccount.private_key.replace(/\\n/g, "\n");
        }
    }
    // Local development: read credentials from the private JSON file.
    else if (process.env.FIREBASE_SERVICE_ACCOUNT_PATH) {
        const credentialsPath =
            process.env.FIREBASE_SERVICE_ACCOUNT_PATH;

        if (!fs.existsSync(credentialsPath)) {
            throw new Error("Firebase service account credentials file not found.");
        }

        serviceAccount = JSON.parse(
            fs.readFileSync(credentialsPath, "utf8")
        );
    } else {
        throw new Error("Firebase service account credentials are not configured.");
    }

    const existingApp = getApps().find(
        app => app.name === "riderapp-push"
    );

    const firebaseApp = existingApp || initializeApp(
        {
            credential: cert(serviceAccount),
        },
        "riderapp-push"
    );

    messagingInstance = getMessaging(firebaseApp);

    return messagingInstance;
}