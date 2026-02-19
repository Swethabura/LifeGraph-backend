import serviceAccount from "../serviceAccountKey.json" assert {type: "json"};
import admin from "firebase-admin";

admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
});

export const verifyFirebaseToken = async (idToken) =>{
    return await admin.auth().verifyIdToken(idToken);
}