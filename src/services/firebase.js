import { initializeApp, getApps, getApp } from "firebase/app";
import { getMessaging, getToken, onMessage } from "firebase/messaging";

// TODO: Replace with your actual Firebase project config
const firebaseConfig = {
    apiKey: "AIzaSyCad96AGDYzcJNBDYczzPUNsakfiDg64b0",
    authDomain: "nusuk123-93d92.firebaseapp.com",
    projectId: "nusuk123-93d92",
    storageBucket: "nusuk123-93d92.firebasestorage.app",
    messagingSenderId: "847998087774",
    appId: "1:847998087774:web:1239781345608529e53acf"
};

let app;
if (getApps().length > 0) {
    app = getApp();
} else {
    app = initializeApp(firebaseConfig);
}

const messaging = getMessaging(app);

export const getFcmToken = async () => {
    console.log('Requesting FCM token...');
    try {
        if (Notification.permission === 'granted') {
            console.log('Notification permission already granted.');
        } else if (Notification.permission === 'denied') {
            console.log('Notification permission denied. Cannot retrieve token.');
            return null;
        } else {
            console.log('Requesting notification permission...');
            const permission = await Notification.requestPermission();
            if (permission !== 'granted') {
                console.log('Notification permission denied after request.');
                return null;
            }
        }

        const currentToken = await getToken(messaging, {
            // TODO: Replace with your actual VAPID key
            vapidKey: 'BL4XYwI_rEfkKrLKbZ-IC_DU-tFQw30ufrZ1EOJdACKRHj1Lcx-XJOhJQsR4l3ZNSbp7hQ6dPTkYOAah5yZ4RTs'
        });

        if (currentToken) {
            console.log('✅ FCM Token:', currentToken);
            return currentToken;
        } else {
            console.log('⚠️ No registration token available. Request permission to generate one.');
            return null;
        }
    } catch (err) {
        console.log('❌ An error occurred while retrieving token. ', err);
        return null;
    }
};

export const onMessageListener = () =>
    new Promise((resolve) => {
        onMessage(messaging, (payload) => {
            resolve(payload);
        });
    });
