// injector.js
(function () {
    console.log("Zip Speech: Injector Loaded");

    // The function that actually builds the UI
    const createInterface = () => {
        // Prevent double-injection
        if (document.getElementById('zip-speech-container')) return;

        console.log("Zip Speech: Creating UI...");

        const container = document.createElement('div');
        container.id = 'zip-speech-container';

        // Inline CSS to ensure it stays on top and looks right in Safari
        container.style.cssText = `
            position: fixed;
            bottom: 20px;
            right: 20px;
            width: 300px;
            background: #ffffff;
            border-radius: 12px;
            box-shadow: 0 4px 15px rgba(0,0,0,0.2);
            z-index: 999999;
            font-family: 'Google Sans', Roboto, Arial, sans-serif;
            overflow: hidden;
            transition: all 0.3s ease;
            display: flex;
            flex-direction: column;
        `;

        // Inner HTML (The Window)
        container.innerHTML = `
            <div style="background: #0056D2; padding: 12px; color: white; display: flex; align-items: center; justify-content: space-between; cursor: move;" id="zip-header">
                <span style="font-weight: 500;">Zip Speech</span>
                <div style="cursor: pointer; opacity: 0.8;" id="zip-minimize">_</div>
            </div>
            <div style="padding: 16px;">
                <textarea id="zip-input" placeholder="Type to speak..." style="
                    width: 100%;
                    height: 80px;
                    border: 1px solid #ddd;
                    border-radius: 8px;
                    padding: 8px;
                    font-size: 14px;
                    resize: none;
                    box-sizing: border-box;
                    margin-bottom: 12px;
                    outline: none;
                "></textarea>
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <select id="zip-voice" style="padding: 4px; border-radius: 4px; border: 1px solid #ddd;">
                        <option value="en-US">US English</option>
                        <option value="en-GB">UK English</option>
                        <option value="fr-FR">French</option>
                        <option value="es-ES">Spanish</option>
                        <option value="de-DE">German</option>
                    </select>
                    <button id="zip-speak-btn" style="
                        background: #0056D2;
                        color: white;
                        border: none;
                        padding: 8px 16px;
                        border-radius: 20px;
                        cursor: pointer;
                        font-weight: 500;
                    ">Speak</button>
                </div>
            </div>
        `;

        document.body.appendChild(container);

        // Logic
        const textarea = container.querySelector('#zip-input');
        const btn = container.querySelector('#zip-speak-btn');
        const voiceSelect = container.querySelector('#zip-voice');

        // Speak Function
        const speak = () => {
            const text = textarea.value.trim();
            if (!text) return;

            console.log("Zip Speech: Sending text to background...");
            // Send to Background -> API -> Audio
            chrome.runtime.sendMessage({
                action: "SPEAK",
                text: text,
                lang: voiceSelect.value
            });

            textarea.value = '';
            textarea.focus();
        };

        btn.addEventListener('click', speak);
        textarea.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                speak();
            }
        });
    };

    // =================================================================
    // THE FIX: Wait for the body to exist before appending
    // =================================================================
    if (document.body) {
        createInterface();
    } else {
        // If body doesn't exist yet (document_start), wait for DOMContentLoaded
        window.addEventListener('DOMContentLoaded', createInterface);
    }

})();