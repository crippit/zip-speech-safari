// background.js
console.log("Zip Speech: Background Service Worker Loaded");

// Helper: Convert Blob to Base64 (so we can send it over messaging)
const blobToBase64 = (blob) => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
};

// Listen for messages from the UI (injector.js)
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "SPEAK") {
        console.log("Zip Speech: Received text to speak:", request.text);

        // We handle the async work here
        handleSpeechRequest(request.text, request.lang, sender.tab.id);

        // Return true to indicate we will respond asynchronously (standard practice)
        return true;
    }
});

async function handleSpeechRequest(text, lang, tabId) {
    try {
        // 1. Construct Google Translate TTS URL
        // client=tw-ob is the public API key for text-to-speech
        const url = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(text)}&tl=${lang || 'en'}&client=tw-ob`;

        // 2. Fetch the Audio (MP3)
        console.log("Zip Speech: Fetching audio from...", url);
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(`TTS Fetch Failed: ${response.statusText}`);
        }

        // 3. Convert to Base64
        const blob = await response.blob();
        const base64Data = await blobToBase64(blob);

        // 4. Send the Audio Data back to the Bridge (content-bridge.js)
        console.log("Zip Speech: Audio downloaded. Sending to tab...");

        await chrome.tabs.sendMessage(tabId, {
            action: "INJECT_AUDIO_DATA",
            data: base64Data
        });

        console.log("Zip Speech: Audio sent successfully.");

    } catch (error) {
        console.error("Zip Speech: Background Error", error);
    }
}