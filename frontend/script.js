document.addEventListener('DOMContentLoaded', () => {
    // TTS Chat Elements
    const sendButton = document.getElementById('sendButton');
    const userInput = document.getElementById('userInput');
    const chatInterface = document.getElementById('chat-interface');
    const audioPlayerTTS = document.getElementById('audioPlayerTTS');

    // Echo Bot Elements
    const startRecordingBtn = document.getElementById('startRecording');
    const stopRecordingBtn = document.getElementById('stopRecording');
    const uploadAudioBtn = document.getElementById('uploadAudioBtn');
    const recordingStatus = document.getElementById('recording-status');
    const playbackAudio = document.getElementById('playback');
    const uploadStatus = document.getElementById('upload-status');
    const transcriptionResult = document.getElementById('transcription-result');

    let mediaRecorder;
    let audioChunks = [];
    let recordedAudioBlob;

    // --- TTS Chat Logic ---
    function addMessage(text, isUser = false, isTyping = false) {
        if (!chatInterface) return; // Prevent error if element is null
        
        const messageDiv = document.createElement('div');
        messageDiv.classList.add('flex', 'mb-4', isUser ? 'justify-end' : 'justify-start');

        const messageBubble = document.createElement('div');
        messageBubble.classList.add(
            'p-4',
            'rounded-xl',
            'shadow-md',
            'max-w-[80%]', 
            'transition-all',
            'duration-300',
            isUser ? 'message-user' : 'message-agent'
        );

        if (isTyping) {
            messageBubble.innerHTML = `
                <div class="flex space-x-1 items-center">
                    <div class="h-2 w-2 bg-gray-400 rounded-full animate-bounce" style="animation-delay: -0.3s;"></div>
                    <div class="h-2 w-2 bg-gray-400 rounded-full animate-bounce" style="animation-delay: -0.15s;"></div>
                    <div class="h-2 w-2 bg-gray-400 rounded-full animate-bounce"></div>
                </div>`;
            messageBubble.id = 'typing-indicator';
            messageBubble.classList.remove('shadow-md'); 
        } else {
            messageBubble.textContent = text;
        }

        messageDiv.appendChild(messageBubble);
        chatInterface.appendChild(messageDiv);
        chatInterface.scrollTop = chatInterface.scrollHeight;

        return messageBubble;
    }

    async function sendMessage() {
        const text = userInput.value.trim();
        if (text === '') return;

        addMessage(text, true); 
        userInput.value = '';

        const typingIndicator = addMessage("", false, true);

        try {
            const response = await fetch('/api/generate-tts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text: text })
            });

            const data = await response.json();
            typingIndicator.parentElement.remove();

            if (response.ok) {
                const audioUrl = data.audioUrl;
                if (audioPlayerTTS) { // Check if element exists before using
                    audioPlayerTTS.src = audioUrl;
                    audioPlayerTTS.play();
                    audioPlayerTTS.classList.remove('hidden');
                }
                addMessage("Playing audio...", false); 
            } else {
                addMessage(`Error: ${data.detail}`, false);
                console.error('API Error:', data.detail);
            }
        } catch (error) {
            console.error('Fetch error:', error);
            typingIndicator.parentElement.remove();
            addMessage('An unexpected error occurred. Please try again.', false);
        }
    }

    if (sendButton) sendButton.addEventListener('click', sendMessage);
    if (userInput) userInput.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
            event.preventDefault();
            sendMessage();
        }
    });

    addMessage("Hello! I'm PersonaChat AI. Type something to hear my voice.", false);

    // --- Echo Bot Logic (Updated for Day 6) ---
    function setRecordingState(isRecording) {
        if (startRecordingBtn) startRecordingBtn.disabled = isRecording;
        if (stopRecordingBtn) stopRecordingBtn.disabled = !isRecording;
        if (uploadAudioBtn) uploadAudioBtn.disabled = isRecording || !recordedAudioBlob;

        if (isRecording) {
            if (startRecordingBtn) {
                startRecordingBtn.classList.add('bg-gray-400', 'cursor-not-allowed');
                startRecordingBtn.classList.remove('bg-teal-600', 'hover:bg-teal-700', 'transform', 'hover:scale-105');
            }
            if (stopRecordingBtn) {
                stopRecordingBtn.classList.remove('bg-gray-400', 'cursor-not-allowed');
                stopRecordingBtn.classList.add('bg-red-600', 'hover:bg-red-700', 'transform', 'hover:scale-105');
            }
            if (recordingStatus) recordingStatus.classList.remove('hidden');
        } else {
            if (startRecordingBtn) {
                startRecordingBtn.classList.remove('bg-gray-400', 'cursor-not-allowed');
                startRecordingBtn.classList.add('bg-teal-600', 'hover:bg-teal-700', 'transform', 'hover:scale-105');
            }
            if (stopRecordingBtn) {
                stopRecordingBtn.classList.add('bg-gray-400', 'cursor-not-allowed');
                stopRecordingBtn.classList.remove('bg-red-600', 'hover:bg-red-700', 'transform', 'hover:scale-105');
            }
            if (recordingStatus) recordingStatus.classList.add('hidden');
        }

        if (recordedAudioBlob && !isRecording) {
            if (uploadAudioBtn) {
                uploadAudioBtn.classList.remove('bg-gray-400', 'cursor-not-allowed');
                uploadAudioBtn.classList.add('bg-teal-600', 'hover:bg-teal-700', 'transform', 'hover:scale-105');
            }
        } else {
            if (uploadAudioBtn) {
                uploadAudioBtn.classList.add('bg-gray-400', 'cursor-not-allowed');
                uploadAudioBtn.classList.remove('bg-teal-600', 'hover:bg-teal-700', 'transform', 'hover:scale-105');
            }
        }
    }

    if (startRecordingBtn) startRecordingBtn.addEventListener('click', async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaRecorder = new MediaRecorder(stream);
            mediaRecorder.start();
            audioChunks = [];
            recordedAudioBlob = null;
            if (playbackAudio) playbackAudio.classList.add('hidden');
            if (uploadStatus) uploadStatus.classList.add('hidden');
            if (transcriptionResult) transcriptionResult.classList.add('hidden');

            mediaRecorder.addEventListener('dataavailable', event => {
                audioChunks.push(event.data);
            });

            setRecordingState(true);
            console.log('Recording started...');

        } catch (err) {
            console.error('Error accessing microphone:', err);
            alert('Microphone access denied or not available. Please check your browser settings.');
        }
    });

    if (stopRecordingBtn) stopRecordingBtn.addEventListener('click', () => {
        if (mediaRecorder && mediaRecorder.state !== 'inactive') {
            mediaRecorder.stop();
            console.log('Recording stopped...');

            mediaRecorder.addEventListener('stop', () => {
                recordedAudioBlob = new Blob(audioChunks, { type: 'audio/webm' });
                const audioUrl = URL.createObjectURL(recordedAudioBlob);
                if (playbackAudio) {
                    playbackAudio.src = audioUrl;
                    playbackAudio.classList.remove('hidden');
                }
                
                mediaRecorder.stream.getTracks().forEach(track => track.stop());
                
                setRecordingState(false);
            });
        }
    });

    if (uploadAudioBtn) uploadAudioBtn.addEventListener('click', async () => {
        if (!recordedAudioBlob) {
            alert('Please record an audio clip first.');
            return;
        }

        const formData = new FormData();
        formData.append('file', recordedAudioBlob, 'audio.webm');

        if (uploadStatus) {
            uploadStatus.textContent = 'Transcribing...';
            uploadStatus.classList.remove('hidden');
        }
        if (transcriptionResult) transcriptionResult.classList.add('hidden');

        try {
            const response = await fetch('/api/transcribe/file', {
                method: 'POST',
                body: formData,
            });

            const data = await response.json();

            if (response.ok) {
                if (uploadStatus) uploadStatus.textContent = 'Transcription successful!';
                if (transcriptionResult) {
                    transcriptionResult.textContent = `Transcription: "${data.transcription}"`;
                    transcriptionResult.classList.remove('hidden');
                }
            } else {
                if (uploadStatus) uploadStatus.textContent = `Transcription failed: ${data.detail}`;
                console.error('Transcription failed:', data.detail);
            }

        } catch (error) {
            if (uploadStatus) uploadStatus.textContent = 'An unexpected error occurred during transcription.';
            console.error('Transcription error:', error);
        }
    });
});