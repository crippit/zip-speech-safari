// content-bridge.js
// Simplified: No injection needed. Just passing messages.

(function () {
    console.log("Zip Speech: Bridge Loaded (Courier Mode)");

    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
        // Filter: We only care about audio data
        if (request.action === "INJECT_AUDIO_DATA" || request.type === "TTS_AUDIO_DATA") {

            console.log("Zip Speech Bridge: Forwarding Audio to Main World...");

            // Post to the window so content-main.js can hear it
            window.postMessage({
                type: "ZIP_SPEECH_AUDIO_DATA",
                data: request.data
            }, "*");
        }
    });
})();