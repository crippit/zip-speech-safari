// content-main.js
(function () {
    // 1. Setup Audio Context & State
    let audioContext = null;
    let mixedDestination = null;
    let micSource = null;

    const getAudioContext = () => {
        if (!audioContext) {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            audioContext = new AudioContextClass();
        }
        return audioContext;
    };

    // 2. Intercept Microphone Requests
    const OriginalGetUserMedia = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);

    navigator.mediaDevices.getUserMedia = async function (constraints) {
        // Pass through if not requesting audio
        if (!constraints || !constraints.audio) {
            return OriginalGetUserMedia(constraints);
        }

        try {
            const rawMicStream = await OriginalGetUserMedia(constraints);
            const ctx = getAudioContext();

            // Create Mixer
            mixedDestination = ctx.createMediaStreamDestination();
            micSource = ctx.createMediaStreamSource(rawMicStream);
            micSource.connect(mixedDestination);

            // Resume context (fix for Safari audio blocking)
            if (ctx.state === 'suspended') {
                await ctx.resume();
            }

            // Spoof Capabilities (Pass real mic stats to Google Meet)
            const mixedStream = mixedDestination.stream;
            const originalTrack = rawMicStream.getAudioTracks()[0];
            const mixedTrack = mixedStream.getAudioTracks()[0];

            if (originalTrack && mixedTrack) {
                mixedTrack.getSettings = () => originalTrack.getSettings();
                if (originalTrack.getCapabilities) {
                    mixedTrack.getCapabilities = () => originalTrack.getCapabilities();
                }
                mixedTrack.applyConstraints = (c) => originalTrack.applyConstraints(c);

                // Keep original track alive so hardware light stays on
                originalTrack.onended = () => {
                    // Optional: handle mic disconnect
                };
            }

            return mixedStream;

        } catch (err) {
            console.error("Zip Speech: Mic interception failed, falling back to default.", err);
            return OriginalGetUserMedia(constraints);
        }
    };

    // 3. Listen for TTS Audio from Extension
    window.addEventListener("message", async (event) => {
        if (!event.data || event.data.type !== "ZIP_SPEECH_AUDIO_DATA") return;

        const ctx = getAudioContext();
        if (ctx.state === 'suspended') await ctx.resume();

        const base64Audio = event.data.data;
        if (!base64Audio) return;

        try {
            // Decode Base64 to ArrayBuffer
            const audioString = atob(base64Audio.split(',')[1]);
            const len = audioString.length;
            const bytes = new Uint8Array(len);
            for (let i = 0; i < len; i++) {
                bytes[i] = audioString.charCodeAt(i);
            }

            // Decode Audio Data
            const audioBuffer = await ctx.decodeAudioData(bytes.buffer);
            const source = ctx.createBufferSource();
            source.buffer = audioBuffer;

            // Connect to Meeting (Virtual Mic)
            if (mixedDestination) {
                source.connect(mixedDestination);
            }

            // Connect to Local Speakers (Monitoring)
            source.connect(ctx.destination);

            source.start(0);

        } catch (err) {
            console.error("Zip Speech: TTS Playback Error", err);
        }
    });
})();