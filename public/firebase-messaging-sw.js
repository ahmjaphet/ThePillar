importScripts('https://www.gstatic.com/firebasejs/9.22.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.22.0/firebase-messaging-compat.js');

const firebaseConfig = {
    apiKey: "AIzaSyDe15DBZvaI2awhAIcpYVx9JIi_YHzNL-s",
    authDomain: "the-pillar-f5488.firebaseapp.com",
    projectId: "the-pillar-f5488",
    storageBucket: "the-pillar-f5488.firebasestorage.app",
    messagingSenderId: "23589848298",
    appId: "1:23589848298:web:425af3ea136007052e0393"
};

firebase.initializeApp(firebaseConfig);

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
    console.log('[firebase-messaging-sw.js] Received background message ', payload);
    // Customize notification here
    const notificationTitle = payload.notification.title;
    const notificationOptions = {
        body: payload.notification.body,
        icon: '/logo192.png' // Ensure this icon exists or remove line
    };

    self.registration.showNotification(notificationTitle, notificationOptions);
});
