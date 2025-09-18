// AI Assistant Application
class AIAssistant {
    constructor() {
        this.init();
        this.currentConversation = [];
        this.currentConversationId = null; // Track current conversation ID
        this.conversationHistory = this.loadConversationHistory();
        this.settings = this.loadSettings();
        this.isRecording = false;
        this.mediaRecorder = null;
        this.recognition = null;
        
        // Initialize theme first
        this.initializeTheme();
        
        // Initialize speech recognition if available
        this.initializeSpeechRecognition();
        
        // Bind event listeners
        this.bindEvents();
        
        // Initialize UI
        this.initializeUI();
    }
    
    init() {
        // Hide loading screen after initialization
        setTimeout(() => {
            const loadingScreen = document.getElementById('loading-screen');
            if (loadingScreen) {
                loadingScreen.classList.add('hidden');
                setTimeout(() => {
                    loadingScreen.remove();
                }, 350);
            }
        }, 2000);
        
        console.log('🤖 Google Gemini AI Assistant initialized');
    }
    
    initializeUI() {
        // Load conversation history in sidebar
        this.renderConversationHistory();
        
        // Apply saved settings
        this.applySettings();
        
        // Auto-resize textarea
        this.initializeAutoResize();
        
        // Load any existing conversation
        if (this.currentConversation.length > 0) {
            this.renderMessages();
        }
    }
    
    bindEvents() {
        // Message input events
        const messageInput = document.getElementById('message-input');
        const sendBtn = document.getElementById('send-btn');
        
        messageInput?.addEventListener('input', this.handleInputChange.bind(this));
        messageInput?.addEventListener('keydown', this.handleKeyDown.bind(this));
        sendBtn?.addEventListener('click', this.sendMessage.bind(this));
        
        // Sidebar events
        const menuToggle = document.getElementById('menu-toggle');
        const sidebarToggle = document.getElementById('sidebar-toggle');
        const newChatBtn = document.getElementById('new-chat-btn');
        
        menuToggle?.addEventListener('click', this.toggleSidebar.bind(this));
        sidebarToggle?.addEventListener('click', this.toggleSidebar.bind(this));
        newChatBtn?.addEventListener('click', this.startNewConversation.bind(this));
        
        // Header actions
        const clearChatBtn = document.getElementById('clear-chat');
        const exportChatBtn = document.getElementById('export-chat');
        const fullscreenToggle = document.getElementById('fullscreen-toggle');
        
        clearChatBtn?.addEventListener('click', this.clearCurrentChat.bind(this));
        exportChatBtn?.addEventListener('click', this.exportConversation.bind(this));
        fullscreenToggle?.addEventListener('click', this.toggleFullscreen.bind(this));
        
        // Settings and theme
        const settingsBtn = document.getElementById('settings-btn');
        const themeToggle = document.getElementById('theme-toggle');
        
        settingsBtn?.addEventListener('click', () => this.openModal('settings-modal'));
        themeToggle?.addEventListener('click', this.toggleTheme.bind(this));
        
        // File upload
        const uploadBtn = document.getElementById('upload-btn');
        const fileInput = document.getElementById('file-input');
        
        uploadBtn?.addEventListener('click', () => fileInput?.click());
        fileInput?.addEventListener('change', this.handleFileUpload.bind(this));
        
        // Voice recording
        const voiceBtn = document.getElementById('voice-btn');
        voiceBtn?.addEventListener('click', this.toggleVoiceRecording.bind(this));
        
        // Suggestion buttons
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('suggestion-btn') || e.target.closest('.suggestion-btn')) {
                const btn = e.target.classList.contains('suggestion-btn') ? e.target : e.target.closest('.suggestion-btn');
                const suggestion = btn.dataset.suggestion;
                if (suggestion) {
                    this.insertSuggestion(suggestion);
                }
            }
        });
        
        // Modal events
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('close-btn') || e.target.dataset.modal) {
                const modalId = e.target.dataset.modal || e.target.closest('.modal')?.id;
                if (modalId) {
                    this.closeModal(modalId);
                }
            }
        });
        
        // Settings modal events
        const saveSettingsBtn = document.getElementById('save-settings');
        saveSettingsBtn?.addEventListener('click', this.saveSettings.bind(this));
        
        // Range input updates
        document.addEventListener('input', (e) => {
            if (e.target.type === 'range') {
                const valueSpan = document.getElementById(e.target.id.replace(/.*/, match => match + '-value'));
                if (valueSpan) {
                    valueSpan.textContent = e.target.value;
                }
            }
        });
        
        // Escape key to close modals
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                const activeModal = document.querySelector('.modal.active');
                if (activeModal) {
                    this.closeModal(activeModal.id);
                }
            }
        });
        
        // Click outside to close sidebar on mobile
        document.addEventListener('click', (e) => {
            const sidebar = document.getElementById('sidebar');
            const menuToggle = document.getElementById('menu-toggle');
            
            if (window.innerWidth <= 1024 && sidebar && !sidebar.contains(e.target) && e.target !== menuToggle) {
                sidebar.classList.add('collapsed');
            }
        });
        
        // Window resize handler
        window.addEventListener('resize', this.handleResize.bind(this));
    }
    
    handleInputChange(e) {
        const input = e.target;
        const sendBtn = document.getElementById('send-btn');
        const charCount = document.querySelector('.char-count');
        
        // Update character count
        const length = input.value.length;
        if (charCount) {
            charCount.textContent = `${length} / 4000`;
            charCount.classList.remove('warning', 'error');
            
            if (length > 3500) {
                charCount.classList.add('warning');
            }
            if (length > 4000) {
                charCount.classList.add('error');
            }
        }
        
        // Enable/disable send button
        if (sendBtn) {
            sendBtn.disabled = length === 0 || length > 4000;
        }
        
        // Auto-resize textarea
        this.autoResize(input);
    }
    
    handleKeyDown(e) {
        if (e.key === 'Enter') {
            if (e.ctrlKey || e.metaKey) {
                e.preventDefault();
                this.sendMessage();
            }
        }
    }
    
    autoResize(textarea) {
        textarea.style.height = 'auto';
        const newHeight = Math.min(textarea.scrollHeight, 200);
        textarea.style.height = newHeight + 'px';
    }
    
    initializeAutoResize() {
        const messageInput = document.getElementById('message-input');
        if (messageInput) {
            this.autoResize(messageInput);
        }
    }
    
    async sendMessage() {
        const messageInput = document.getElementById('message-input');
        const message = messageInput?.value.trim();
        
        if (!message) return;
        
        // Clear input and reset height
        messageInput.value = '';
        messageInput.style.height = '48px';
        
        // Update character count
        const charCount = document.querySelector('.char-count');
        if (charCount) {
            charCount.textContent = '0 / 4000';
            charCount.classList.remove('warning', 'error');
        }
        
        // Disable send button
        const sendBtn = document.getElementById('send-btn');
        if (sendBtn) sendBtn.disabled = true;
        
        // Hide welcome message
        this.hideWelcomeMessage();
        
        // Add user message to conversation
        const userMessage = {
            role: 'user',
            content: message,
            timestamp: new Date().toISOString()
        };
        
        this.currentConversation.push(userMessage);
        this.renderMessage(userMessage);
        
        // Show typing indicator
        this.showTypingIndicator();
        
        try {
            // Send to AI API
            const aiResponse = await this.callAI(message);
            
            // Hide typing indicator
            this.hideTypingIndicator();
            
            // Add AI response to conversation
            const aiMessage = {
                role: 'assistant',
                content: aiResponse,
                timestamp: new Date().toISOString()
            };
            
            this.currentConversation.push(aiMessage);
            this.renderMessage(aiMessage);
            
            // Save conversation
            this.saveConversation();
            
        } catch (error) {
            console.error('Error sending message:', error);
            this.hideTypingIndicator();
            
            // Test mode: provide mock responses
            const mockResponse = this.getMockResponse(message);
            if (mockResponse) {
                const aiMessage = {
                    role: 'assistant',
                    content: mockResponse,
                    timestamp: new Date().toISOString()
                };
                
                this.currentConversation.push(aiMessage);
                this.renderMessage(aiMessage);
                this.saveConversation();
            } else {
                this.showErrorMessage('Failed to get response. Please check your API configuration and try again.');
            }
        }
        
        // Scroll to bottom
        this.scrollToBottom();
    }
    
    async callAI(message) {
        // API key is now handled server-side, no need to send from client
        
        // Prepare conversation context
        const messages = this.currentConversation.map(msg => ({
            role: msg.role,
            content: msg.content
        }));
        
        const requestData = {
            messages: messages,
            temperature: parseFloat(this.settings.temperature) || 0.7,
            max_tokens: parseInt(this.settings.maxTokens) || 2048
        };
        
        const response = await fetch('api/deepspek.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(requestData)
        });
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
        }
        
        const data = await response.json();
        
        if (data.error) {
            throw new Error(data.error);
        }
        
        return data.response || 'Sorry, I couldn\'t generate a response.';
    }
    
    renderMessage(message) {
        const messagesContainer = document.getElementById('messages');
        if (!messagesContainer) return;
        
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${message.role === 'user' ? 'user-message' : 'ai-message'}`;
        
        const isUser = message.role === 'user';
        const avatarContent = isUser ? this.getUserInitial() : '<div class="diamond small"><span class="letter">A</span></div>';
        const avatarClass = isUser ? 'user-avatar' : 'ai-avatar';
        
        messageDiv.innerHTML = `
            <div class="avatar ${avatarClass}">
                ${avatarContent}
            </div>
            <div class="message-content">
                <div class="message-text">${this.formatMessage(message.content)}</div>
                <div class="message-meta">
                    <span class="timestamp">${this.formatTimestamp(message.timestamp)}</span>
                    <div class="message-actions">
                        <button class="message-action" onclick="app.copyMessage(this)" title="Copy">
                            <i class="fas fa-copy"></i>
                        </button>
                        ${!isUser ? '<button class="message-action" onclick="app.regenerateResponse(this)" title="Regenerate"><i class="fas fa-redo"></i></button>' : ''}
                    </div>
                </div>
            </div>
        `;
        
        messagesContainer.appendChild(messageDiv);
        
        // Apply syntax highlighting
        requestAnimationFrame(() => {
            if (typeof Prism !== 'undefined') {
                Prism.highlightAllUnder(messageDiv);
            }
            
            // Animate message appearance
            messageDiv.style.opacity = '1';
            messageDiv.style.transform = 'translateY(0)';
        });
    }
    
    renderMessages() {
        const messagesContainer = document.getElementById('messages');
        if (!messagesContainer) return;
        
        messagesContainer.innerHTML = '';
        this.currentConversation.forEach(message => {
            this.renderMessage(message);
        });
        
        this.scrollToBottom();
    }
    
    formatMessage(content) {
        let formatted = content;
        
        // Auto-detect and wrap HTML code
        if (formatted.includes('<') && formatted.includes('>') && !formatted.includes('```')) {
            const htmlMatch = formatted.match(/<!DOCTYPE[\s\S]*?<\/html>|<html[\s\S]*?<\/html>|(<[a-zA-Z][^>]*>[\s\S]*?<\/[a-zA-Z]+>[\s\S]*?){2,}/gi);
            if (htmlMatch) {
                htmlMatch.forEach(match => {
                    if (match.length > 50) {
                        formatted = formatted.replace(match, `\n\`\`\`html\n${match.trim()}\n\`\`\`\n`);
                    }
                });
            }
        }
        
        // Auto-detect and wrap JavaScript code
        if ((formatted.includes('function') || formatted.includes('const ') || formatted.includes('let ')) && !formatted.includes('```')) {
            const jsMatch = formatted.match(/function\s+\w+[\s\S]*?\}|(const|let|var)\s+\w+[\s\S]*?[;}]/gi);
            if (jsMatch) {
                jsMatch.forEach(match => {
                    if (match.length > 30) {
                        formatted = formatted.replace(match, `\n\`\`\`javascript\n${match.trim()}\n\`\`\`\n`);
                    }
                });
            }
        }
        
        // Handle code blocks with Monaco Editor (VS Code engine)
        formatted = formatted.replace(/```(\w+)?\n?([\s\S]*?)```/g, (match, language, code) => {
            const lang = language || this.detectLanguage(code.trim());
            
            // Format asynchronously but return placeholder first
            const placeholder = `<div class="formatting-placeholder" data-lang="${lang}" data-code="${btoa(encodeURIComponent(code.trim()))}">Formatting code...</div>`;
            
            // Format in background
            this.formatCodeWithMonaco(code.trim(), lang).then(formattedCode => {
                const escapedCode = this.escapeHtml(formattedCode);
                const codeBlock = `<pre class="code-block"><code class="language-${lang}">${escapedCode}</code></pre>`;
                
                // Replace placeholder with formatted code
                const placeholders = document.querySelectorAll(`.formatting-placeholder[data-lang="${lang}"]`);
                placeholders.forEach(placeholder => {
                    if (placeholder.dataset.code === btoa(encodeURIComponent(code.trim()))) {
                        placeholder.outerHTML = codeBlock;
                        // Re-apply syntax highlighting
                        if (typeof Prism !== 'undefined') {
                            Prism.highlightAll();
                        }
                    }
                });
            });
            
            return placeholder;
        });
        
        // Handle inline code
        formatted = formatted.replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>');
        
        // Handle bold text
        formatted = formatted.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        
        // Handle italic text
        formatted = formatted.replace(/\*(.*?)\*/g, '<em>$1</em>');
        
        // Handle line breaks
        formatted = formatted.replace(/\n/g, '<br>');
        
        return formatted;
    }
    
    async initMonaco() {
        if (this.monacoReady) return;
        
        try {
            console.log('🎆 Initializing Monaco Editor (VS Code engine)...');
            
            // Configure Monaco loader
            require.config({ paths: { vs: 'https://cdn.jsdelivr.net/npm/monaco-editor@0.44.0/min/vs' } });
            
            return new Promise((resolve) => {
                require(['vs/editor/editor.main'], () => {
                    this.monacoReady = true;
                    console.log('✅ Monaco Editor ready!');
                    resolve();
                });
            });
        } catch (error) {
            console.warn('⚠️ Monaco failed to load:', error);
            this.monacoReady = false;
        }
    }
    
    async formatCodeWithMonaco(code, language) {
        try {
            await this.initMonaco();
            
            if (!this.monacoReady) {
                console.log('🛠️ Monaco not available, using simple format');
                return this.simpleFormat(code, language);
            }
            
            console.log('🎆 Formatting with Monaco Editor:', language);
            
            // Create a temporary model for formatting
            const model = monaco.editor.createModel(code, this.getMonacoLanguage(language));
            
            // Format the code using Monaco's built-in formatter
            const formatted = await monaco.editor.getModel(model.uri)
                .then(model => {
                    return monaco.editor.format(model, {
                        insertSpaces: true,
                        tabSize: 2
                    });
                })
                .then(() => model.getValue())
                .catch(error => {
                    console.warn('⚠️ Monaco formatting failed:', error);
                    return code;
                });
            
            // Clean up
            model.dispose();
            
            console.log('✅ Monaco formatting successful');
            return formatted;
            
        } catch (error) {
            console.warn('❌ Monaco formatting error:', error);
            return this.simpleFormat(code, language);
        }
    }
    
    getMonacoLanguage(language) {
        const langMap = {
            'javascript': 'javascript',
            'js': 'javascript', 
            'typescript': 'typescript',
            'ts': 'typescript',
            'html': 'html',
            'css': 'css',
            'json': 'json',
            'python': 'python',
            'java': 'java',
            'csharp': 'csharp',
            'cpp': 'cpp',
            'c': 'c',
            'php': 'php',
            'sql': 'sql'
        };
        return langMap[language.toLowerCase()] || 'plaintext';
    }
    
    simpleFormat(code, language) {
        console.log('📝 Simple formatting for:', language);
        
        let formatted = code.trim();
        const lang = language.toLowerCase();
        
        // JSON formatting
        if (lang === 'json') {
            try {
                const parsed = JSON.parse(formatted);
                return JSON.stringify(parsed, null, 2);
            } catch (e) {
                return formatted;
            }
        }
        
        // Basic HTML formatting
        if (lang === 'html') {
            formatted = formatted.replace(/></g, '>\n<');
            formatted = formatted.replace(/(<!DOCTYPE[^>]*>)/gi, '$1\n');
            formatted = formatted.replace(/(<html[^>]*>)/gi, '$1\n');
            formatted = formatted.replace(/(<\/html>)/gi, '\n$1');
            return formatted;
        }
        
        // Basic JavaScript/CSS formatting
        if (lang === 'javascript' || lang === 'css' || lang === 'js') {
            formatted = formatted.replace(/;(?!\s*\n)/g, ';\n');
            formatted = formatted.replace(/{(?!\s*\n)/g, '{\n');
            formatted = formatted.replace(/}(?!\s*\n)/g, '\n}');
        }
        
        // Clean up
        formatted = formatted.replace(/\n\s*\n+/g, '\n\n');
        return formatted.trim();
    }
    
    basicCleanCode(code) {
        let cleaned = code.trim();
        console.log('🛠️ Basic formatting for:', cleaned.substring(0, 50) + '...');
        
        // HTML formatting
        if (cleaned.includes('<') && cleaned.includes('>')) {
            cleaned = cleaned.replace(/></g, '>\n<');
            cleaned = cleaned.replace(/(<!DOCTYPE[^>]*>)/gi, '$1\n');
            cleaned = cleaned.replace(/(<html[^>]*>)/gi, '$1\n');
            cleaned = cleaned.replace(/(<\/html>)/gi, '\n$1');
            cleaned = cleaned.replace(/(<head[^>]*>)/gi, '$1\n');
            cleaned = cleaned.replace(/(<\/head>)/gi, '\n$1\n');
            cleaned = cleaned.replace(/(<body[^>]*>)/gi, '$1\n');
            cleaned = cleaned.replace(/(<\/body>)/gi, '\n$1');
            cleaned = cleaned.replace(/(<script[^>]*>)/gi, '$1\n');
            cleaned = cleaned.replace(/(<\/script>)/gi, '\n$1\n');
            cleaned = cleaned.replace(/(<style[^>]*>)/gi, '$1\n');
            cleaned = cleaned.replace(/(<\/style>)/gi, '\n$1\n');
            
            // Apply basic indentation for HTML
            const lines = cleaned.split('\n');
            let indent = 0;
            cleaned = lines.map(line => {
                line = line.trim();
                if (!line) return '';
                
                if (line.startsWith('</')) indent = Math.max(0, indent - 1);
                const result = '  '.repeat(indent) + line;
                if (line.startsWith('<') && !line.startsWith('</') && !line.endsWith('/>') && !line.includes('</')) {
                    indent++;
                }
                return result;
            }).join('\n');
        }
        
        // JavaScript/CSS formatting
        else if (cleaned.includes('{') && cleaned.includes('}')) {
            cleaned = cleaned.replace(/;(?!\s*\n)/g, ';\n');
            cleaned = cleaned.replace(/{(?!\s*\n)/g, '{\n');
            cleaned = cleaned.replace(/}(?!\s*\n)/g, '\n}\n');
            
            // Apply basic indentation
            const lines = cleaned.split('\n');
            let indent = 0;
            cleaned = lines.map(line => {
                line = line.trim();
                if (!line) return '';
                
                if (line.startsWith('}')) indent = Math.max(0, indent - 1);
                const result = '  '.repeat(indent) + line;
                if (line.endsWith('{')) indent++;
                return result;
            }).join('\n');
        }
        
        // Python formatting
        else if (cleaned.includes('def ') || cleaned.includes('import ') || cleaned.includes('for ') || cleaned.includes('if ')) {
            cleaned = cleaned.replace(/;/g, '\n');  // Python doesn't use semicolons much
            
            const lines = cleaned.split('\n');
            let indent = 0;
            cleaned = lines.map(line => {
                line = line.trim();
                if (!line || line.startsWith('#')) return line;
                
                // Decrease indent for dedent keywords
                if (line.startsWith('except ') || line.startsWith('elif ') || 
                    line.startsWith('else:') || line.startsWith('finally:')) {
                    indent = Math.max(0, indent - 1);
                }
                
                const result = '    '.repeat(indent) + line;  // Python uses 4 spaces
                
                // Increase indent after colon
                if (line.endsWith(':')) {
                    indent++;
                }
                
                return result;
            }).join('\n');
        }
        
        // Clean up multiple newlines
        cleaned = cleaned.replace(/\n\s*\n+/g, '\n\n');
        cleaned = cleaned.replace(/^\n+|\n+$/g, '');
        
        console.log('✅ Basic formatting complete');
        return cleaned;
    }
    
    detectLanguage(code) {
        const lower = code.toLowerCase();
        
        // HTML detection
        if (lower.includes('<!doctype') || lower.includes('<html') || 
            lower.includes('<head') || lower.includes('<body') ||
            (lower.includes('<') && lower.includes('>') && lower.includes('</'))) {
            return 'html';
        }
        
        // CSS detection
        if ((lower.includes('{') && lower.includes('}') && lower.includes(':')) ||
            lower.includes('@media') || lower.includes('background:') || lower.includes('color:')) {
            return 'css';
        }
        
        // JavaScript detection
        if (lower.includes('function') || lower.includes('const ') || lower.includes('let ') ||
            lower.includes('var ') || lower.includes('console.log') || lower.includes('=>')) {
            return 'javascript';
        }
        
        // TypeScript detection
        if (lower.includes('interface ') || lower.includes('type ') || lower.includes(': string') ||
            lower.includes(': number') || lower.includes(': boolean')) {
            return 'typescript';
        }
        
        // JSON detection
        if ((lower.startsWith('{') && lower.endsWith('}')) || lower.includes('":') ||
            (lower.startsWith('[') && lower.endsWith(']'))) {
            return 'json';
        }
        
        // Python detection
        if (lower.includes('def ') || lower.includes('import ') || lower.includes('print(')) {
            return 'python';
        }
        
        // PHP detection
        if (lower.includes('<?php') || lower.includes('echo ') || lower.includes('$_')) {
            return 'php';
        }
        
        return 'plaintext';
    }
    
    escapeHtml(text) {
        const map = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        };
        return text.replace(/[&<>"']/g, m => map[m]);
    }
    
    getMockResponse(userMessage) {
        const msg = userMessage.toLowerCase();
        
        if (msg.includes('html') || msg.includes('web') || msg.includes('site')) {
            return `İşte HTML örneği:\n\n<!DOCTYPE html><html><head><title>Test Sayfası</title><style>body{font-family:Arial,sans-serif;margin:40px;background:#f0f0f0;}h1{color:#333;}button{background:#4CAF50;color:white;padding:10px 20px;border:none;border-radius:4px;cursor:pointer;}</style></head><body><h1>Merhaba Dünya!</h1><p>Bu bir test sayfasıdır.</p><button onclick=\"alert('Merhaba!')\">Tıkla</button></body></html>\n\nKod otomatik formatlanacak!`;
        }
        
        if (msg.includes('javascript') || msg.includes('js')) {
            return `İşte JavaScript örneği:\n\nfunction hesapla(a,b){return a+b;}const sonuc=hesapla(5,3);console.log(\"Sonuç:\",sonuc);const dizi=[1,2,3,4,5];dizi.forEach(function(item){console.log(item*2);});\n\nKod düzenli formatlanacak!`;
        }
        
        if (msg.includes('python')) {
            return `Python örneği:\n\ndef fibonacci(n):if n<=1:return n;else:return fibonacci(n-1)+fibonacci(n-2);for i in range(10):print(f\"Fibonacci {i}: {fibonacci(i)}\");\n\nPython kodu düzenli formatlanacak!`;
        }
        
        if (msg.includes('java')) {
            return `Java örneği:\n\npublic class HelloWorld{public static void main(String[] args){System.out.println(\"Hello World!\");for(int i=0;i<5;i++){System.out.println(\"Sayı: \"+i);}}}\n\nJava kodu düzenli formatlanacak!`;
        }
        
        if (msg.includes('json')) {
            return `JSON örneği:\n\n{\"name\":\"Ahmet\",\"age\":30,\"city\":\"Istanbul\",\"hobbies\":[\"programming\",\"reading\",\"gaming\"],\"address\":{\"street\":\"Ataşehir\",\"zipCode\":\"34750\"}}\n\nJSON otomatik düzenlenecek!`;
        }
        
        if (msg.includes('css')) {
            return `CSS örneği:\n\nbody{margin:0;padding:0;font-family:Arial,sans-serif;}.container{max-width:1200px;margin:0 auto;padding:20px;}.card{background:white;border-radius:8px;padding:20px;box-shadow:0 2px 4px rgba(0,0,0,0.1);}.button{background:#007bff;color:white;padding:10px 20px;border:none;border-radius:4px;cursor:pointer;}\n\nCSS otomatik düzenlenecek!`;
        }
        
        if (msg.includes('oyun') || msg.includes('snake') || msg.includes('yılan')) {
            return `Yılan oyunu:\n\n<!DOCTYPE html><html><head><title>Yılan Oyunu</title><style>body{display:flex;justify-content:center;align-items:center;min-height:100vh;margin:0;background:#222;}canvas{border:2px solid #fff;}</style></head><body><canvas id=\"gameCanvas\" width=\"400\" height=\"400\"></canvas><script>const canvas=document.getElementById('gameCanvas');const ctx=canvas.getContext('2d');const gridSize=20;let snake=[{x:10,y:10}];let food={x:5,y:5};let dx=1,dy=0;function gameLoop(){update();draw();}function update(){const head={x:snake[0].x+dx,y:snake[0].y+dy};if(head.x<0||head.x>=20||head.y<0||head.y>=20){alert('Oyun Bitti!');location.reload();return;}snake.unshift(head);if(head.x===food.x&&head.y===food.y){food={x:Math.floor(Math.random()*20),y:Math.floor(Math.random()*20)};}else{snake.pop();}}function draw(){ctx.fillStyle='black';ctx.fillRect(0,0,400,400);ctx.fillStyle='green';snake.forEach(segment=>{ctx.fillRect(segment.x*gridSize,segment.y*gridSize,gridSize,gridSize);});ctx.fillStyle='red';ctx.fillRect(food.x*gridSize,food.y*gridSize,gridSize,gridSize);}document.addEventListener('keydown',(e)=>{switch(e.key){case 'ArrowUp':if(dy!==1){dx=0;dy=-1;}break;case 'ArrowDown':if(dy!==-1){dx=0;dy=1;}break;case 'ArrowLeft':if(dx!==1){dx=-1;dy=0;}break;case 'ArrowRight':if(dx!==-1){dx=1;dy=0;}break;}});setInterval(gameLoop,150);</script></body></html>\n\nTam çalışan oyun kodu!`;
        }
        
        return `**🎆 Monaco Editor ile Profesyonel Formatlama**\n\nAPI bağlantısı kurulamadı. Monaco Editor'u test etmek için:\n\n• \"HTML örneği ver\"\n• \"JavaScript kodu yaz\"\n• \"CSS stilleri\"\n• \"JSON örneği\"\n• \"Yılan oyunu yap\"\n\n🏆 **Monaco Editor (VS Code motoru!):**\n• Visual Studio Code ile aynı motor\n• Microsoft'un resmi editoru\n• Profesyonel kod formatlama\n• 10+ programlama dili desteği\n\n⚙️ **Özellikler:**\n• Otomatik indentasyon\n• Akıllı syntax düzeltme\n• Animasyonlu loading\n• Async formatla (hızlı!)\n\n🚀 **Visual Studio kalitesinde!**`;
    }
    
    formatTimestamp(timestamp) {
        const date = new Date(timestamp);
        const now = new Date();
        const diff = now - date;
        
        if (diff < 60000) return 'Just now';
        if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
        if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
        
        return date.toLocaleDateString();
    }
    
    getUserInitial() {
        return 'U'; // You can customize this to get user's actual initial
    }
    
    showTypingIndicator() {
        const typingIndicator = document.getElementById('typing-indicator');
        if (typingIndicator) {
            typingIndicator.classList.add('active');
            this.scrollToBottom();
        }
    }
    
    hideTypingIndicator() {
        const typingIndicator = document.getElementById('typing-indicator');
        if (typingIndicator) {
            typingIndicator.classList.remove('active');
        }
    }
    
    hideWelcomeMessage() {
        const welcomeMessage = document.getElementById('welcome-message');
        if (welcomeMessage) {
            welcomeMessage.style.display = 'none';
        }
    }
    
    showErrorMessage(error) {
        const messagesContainer = document.getElementById('messages');
        if (!messagesContainer) return;
        
        const errorDiv = document.createElement('div');
        errorDiv.className = 'message ai-message error';
        errorDiv.innerHTML = `
            <div class="avatar ai-avatar">
                <div class="diamond small"><span class="letter">A</span></div>
            </div>
            <div class="message-content">
                <div class="message-text" style="color: var(--error);">
                    <i class="fas fa-exclamation-triangle"></i> ${error}
                </div>
            </div>
        `;
        
        messagesContainer.appendChild(errorDiv);
        this.scrollToBottom();
    }
    
    scrollToBottom() {
        const chatContainer = document.getElementById('chat-container');
        if (chatContainer) {
            setTimeout(() => {
                chatContainer.scrollTop = chatContainer.scrollHeight;
            }, 100);
        }
    }
    
    // Sidebar functionality
    toggleSidebar() {
        const sidebar = document.getElementById('sidebar');
        if (sidebar) {
            sidebar.classList.toggle('collapsed');
        }
    }
    
    startNewConversation() {
        this.currentConversation = [];
        this.currentConversationId = null; // Reset conversation ID
        this.renderMessages();
        
        // Show welcome message
        const welcomeMessage = document.getElementById('welcome-message');
        if (welcomeMessage) {
            welcomeMessage.style.display = 'flex';
        }
        
        // Clear input
        const messageInput = document.getElementById('message-input');
        if (messageInput) {
            messageInput.value = '';
            messageInput.style.height = '48px';
        }
        
        // Reset character count
        const charCount = document.querySelector('.char-count');
        if (charCount) {
            charCount.textContent = '0 / 4000';
            charCount.classList.remove('warning', 'error');
        }
        
        // Close sidebar on mobile
        if (window.innerWidth <= 1024) {
            this.toggleSidebar();
        }
    }
    
    async clearCurrentChat() {
        const result = await Swal.fire({
            title: 'Konuşmayı Temizle',
            text: 'Bu konuşmayı temizlemek istediğinize emin misiniz?',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Evet, Temizle',
            cancelButtonText: 'İptal',
            background: 'var(--gradient-card)',
            color: 'var(--text-primary)',
            confirmButtonColor: '#D4AF37',
            cancelButtonColor: '#64748b',
            customClass: {
                popup: 'swal-dark-theme'
            }
        });
        
        if (result.isConfirmed) {
            this.startNewConversation();
        }
    }
    
    exportConversation() {
        if (this.currentConversation.length === 0) {
            Swal.fire({
                title: 'Konuşma Bulunamadı',
                text: 'Dışa aktarılacak konuşma yok',
                icon: 'info',
                confirmButtonText: 'Tamam',
                background: 'var(--gradient-card)',
                color: 'var(--text-primary)',
                confirmButtonColor: '#D4AF37',
                customClass: {
                    popup: 'swal-dark-theme'
                }
            });
            return;
        }
        
        const exportData = {
            conversation: this.currentConversation,
            exportedAt: new Date().toISOString(),
            title: this.generateConversationTitle()
        };
        
        const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `deepspek-conversation-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        
        URL.revokeObjectURL(url);
    }
    
    toggleFullscreen() {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen();
        } else {
            document.exitFullscreen();
        }
    }
    
    // Theme functionality
    toggleTheme() {
        const currentTheme = document.body.getAttribute('data-theme') || 'dark';
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        
        // Apply theme
        document.body.setAttribute('data-theme', newTheme);
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        
        // Update button
        this.updateThemeButton(newTheme);
    }
    
    updateThemeButton(theme) {
        const themeToggle = document.getElementById('theme-toggle');
        const icon = themeToggle?.querySelector('i');
        const text = themeToggle?.querySelector('span');
        
        if (theme === 'light') {
            icon?.classList.remove('fa-moon');
            icon?.classList.add('fa-sun');
            if (text) text.textContent = 'Aydınlık Mod';
        } else {
            icon?.classList.remove('fa-sun');
            icon?.classList.add('fa-moon');
            if (text) text.textContent = 'Karanlık Mod';
        }
    }
    
    // File upload functionality
    handleFileUpload(e) {
        const files = Array.from(e.target.files);
        if (files.length === 0) return;
        
        files.forEach(async (file) => {
            if (file.size > 10 * 1024 * 1024) { // 10MB limit
                await Swal.fire({
                    title: 'Dosya Çok Büyük',
                    text: `"${file.name}" dosyası çok büyük. Maksimum boyut 10MB.`,
                    icon: 'error',
                    confirmButtonText: 'Tamam',
                    background: 'var(--gradient-card)',
                    color: 'var(--text-primary)',
                    confirmButtonColor: '#D4AF37',
                    customClass: {
                        popup: 'swal-dark-theme'
                    }
                });
                return;
            }
            
            this.processFile(file);
        });
        
        // Reset file input
        e.target.value = '';
    }
    
    async processFile(file) {
        try {
            let content = '';
            
            if (file.type.startsWith('text/') || file.name.endsWith('.txt')) {
                content = await this.readTextFile(file);
            } else if (file.type === 'application/json') {
                content = await this.readTextFile(file);
            } else if (file.name.endsWith('.pdf')) {
                content = 'PDF file uploaded (content extraction not implemented yet)';
            } else if (file.type.startsWith('image/')) {
                content = 'Image file uploaded (image analysis not implemented yet)';
            } else {
                content = `File "${file.name}" uploaded (type: ${file.type})`;
            }
            
            // Add file reference to current message input
            const messageInput = document.getElementById('message-input');
            if (messageInput) {
                const currentText = messageInput.value;
                const fileRef = `[File: ${file.name}]\n${content}\n\n${currentText}`;
                messageInput.value = fileRef;
                this.handleInputChange({ target: messageInput });
            }
            
        } catch (error) {
            console.error('Error processing file:', error);
            await Swal.fire({
                title: 'Dosya Hatası',
                text: `"${file.name}" dosyasını işlerken hata oluştu: ${error.message}`,
                icon: 'error',
                confirmButtonText: 'Tamam',
                background: 'var(--gradient-card)',
                color: 'var(--text-primary)',
                confirmButtonColor: '#D4AF37',
                customClass: {
                    popup: 'swal-dark-theme'
                }
            });
        }
    }
    
    readTextFile(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = e => resolve(e.target.result);
            reader.onerror = reject;
            reader.readAsText(file);
        });
    }
    
    // Voice functionality
    initializeSpeechRecognition() {
        if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            this.recognition = new SpeechRecognition();
            
            this.recognition.continuous = false;
            this.recognition.interimResults = true;
            this.recognition.lang = 'en-US';
            
            this.recognition.onresult = (event) => {
                let transcript = '';
                for (let i = event.resultIndex; i < event.results.length; i++) {
                    transcript += event.results[i][0].transcript;
                }
                
                const messageInput = document.getElementById('message-input');
                if (messageInput) {
                    messageInput.value = transcript;
                    this.handleInputChange({ target: messageInput });
                }
            };
            
            this.recognition.onerror = (event) => {
                console.error('Speech recognition error:', event.error);
                this.stopVoiceRecording();
            };
            
            this.recognition.onend = () => {
                this.stopVoiceRecording();
            };
        }
    }
    
    async toggleVoiceRecording() {
        const voiceBtn = document.getElementById('voice-btn');
        
        if (!this.recognition) {
            await Swal.fire({
                title: 'Ses Tanıma Desteklenmiyor',
                text: 'Tarayıcınız ses tanıma özelliğini desteklemiyor',
                icon: 'warning',
                confirmButtonText: 'Tamam',
                background: 'var(--gradient-card)',
                color: 'var(--text-primary)',
                confirmButtonColor: '#D4AF37',
                customClass: {
                    popup: 'swal-dark-theme'
                }
            });
            return;
        }
        
        if (this.isRecording) {
            this.stopVoiceRecording();
        } else {
            this.startVoiceRecording();
        }
    }
    
    startVoiceRecording() {
        const voiceBtn = document.getElementById('voice-btn');
        
        this.isRecording = true;
        voiceBtn?.classList.add('recording');
        
        try {
            this.recognition.start();
        } catch (error) {
            console.error('Error starting speech recognition:', error);
            this.stopVoiceRecording();
        }
    }
    
    stopVoiceRecording() {
        const voiceBtn = document.getElementById('voice-btn');
        
        this.isRecording = false;
        voiceBtn?.classList.remove('recording');
        
        if (this.recognition) {
            this.recognition.stop();
        }
    }
    
    // Modal functionality
    openModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.add('active');
            document.body.style.overflow = 'hidden';
        }
    }
    
    closeModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.remove('active');
            document.body.style.overflow = '';
        }
    }
    
    // Settings functionality
    loadSettings() {
        const defaultSettings = {
            apiKey: '',
            temperature: 0.7,
            maxTokens: 2048,
            soundEffects: true,
            autoScroll: true,
            saveHistory: true
        };
        
        try {
            const saved = localStorage.getItem('deepspek-settings');
            return saved ? { ...defaultSettings, ...JSON.parse(saved) } : defaultSettings;
        } catch {
            return defaultSettings;
        }
    }
    
    saveSettings() {
        const settings = {
            apiKey: document.getElementById('api-key')?.value || '',
            temperature: parseFloat(document.getElementById('temperature')?.value) || 0.7,
            maxTokens: parseInt(document.getElementById('max-tokens')?.value) || 2048,
            soundEffects: document.getElementById('sound-effects')?.checked || false,
            autoScroll: document.getElementById('auto-scroll')?.checked || false,
            saveHistory: document.getElementById('save-history')?.checked || false
        };
        
        this.settings = settings;
        localStorage.setItem('deepspek-settings', JSON.stringify(settings));
        
        this.closeModal('settings-modal');
        
        // Show success message
        this.showNotification('Ayarlar kaydet edildi!', 'success');
    }
    
    applySettings() {
        // Populate settings modal with current values
        const apiKeyInput = document.getElementById('api-key');
        const temperatureInput = document.getElementById('temperature');
        const maxTokensInput = document.getElementById('max-tokens');
        const soundEffectsInput = document.getElementById('sound-effects');
        const autoScrollInput = document.getElementById('auto-scroll');
        const saveHistoryInput = document.getElementById('save-history');
        
        if (apiKeyInput) apiKeyInput.value = this.settings.apiKey || '';
        if (temperatureInput) {
            temperatureInput.value = this.settings.temperature || 0.7;
            const tempValue = document.getElementById('temp-value');
            if (tempValue) tempValue.textContent = this.settings.temperature || 0.7;
        }
        if (maxTokensInput) {
            maxTokensInput.value = this.settings.maxTokens || 2048;
            const tokensValue = document.getElementById('tokens-value');
            if (tokensValue) tokensValue.textContent = this.settings.maxTokens || 2048;
        }
        if (soundEffectsInput) soundEffectsInput.checked = this.settings.soundEffects !== false;
        if (autoScrollInput) autoScrollInput.checked = this.settings.autoScroll !== false;
        if (saveHistoryInput) saveHistoryInput.checked = this.settings.saveHistory !== false;
        
        // Apply saved theme
        this.initializeTheme();
    }
    
    initializeTheme() {
        const savedTheme = localStorage.getItem('theme') || 'dark';
        
        document.body.setAttribute('data-theme', savedTheme);
        document.documentElement.setAttribute('data-theme', savedTheme);
        
        // Wait for DOM to be ready, then update button
        setTimeout(() => {
            this.updateThemeButton(savedTheme);
        }, 100);
    }
    
    // Conversation history
    loadConversationHistory() {
        try {
            const saved = localStorage.getItem('deepspek-history');
            return saved ? JSON.parse(saved) : [];
        } catch {
            return [];
        }
    }
    
    saveConversation() {
        if (!this.settings.saveHistory || this.currentConversation.length === 0) return;
        
        // Create conversation ID only if this is a new conversation
        if (!this.currentConversationId) {
            this.currentConversationId = Date.now().toString();
        }
        
        const title = this.generateConversationTitle();
        
        const conversation = {
            id: this.currentConversationId,
            title,
            messages: [...this.currentConversation],
            createdAt: this.getConversationCreatedDate(),
            updatedAt: new Date().toISOString()
        };
        
        // Update existing conversation or add new one
        const existingIndex = this.conversationHistory.findIndex(c => c.id === this.currentConversationId);
        if (existingIndex >= 0) {
            // Update existing conversation
            this.conversationHistory[existingIndex] = conversation;
        } else {
            // Add new conversation at the beginning
            this.conversationHistory.unshift(conversation);
        }
        
        // Keep only last 50 conversations
        this.conversationHistory = this.conversationHistory.slice(0, 50);
        
        localStorage.setItem('deepspek-history', JSON.stringify(this.conversationHistory));
        this.renderConversationHistory();
    }
    
    getConversationCreatedDate() {
        // If conversation already exists, keep its original creation date
        const existing = this.conversationHistory.find(c => c.id === this.currentConversationId);
        return existing ? existing.createdAt : new Date().toISOString();
    }
    
    generateConversationTitle() {
        if (this.currentConversation.length === 0) return 'New Conversation';
        
        const firstUserMessage = this.currentConversation.find(msg => msg.role === 'user');
        if (firstUserMessage) {
            const title = firstUserMessage.content.substring(0, 50);
            return title.length < firstUserMessage.content.length ? title + '...' : title;
        }
        
        return 'New Conversation';
    }
    
    renderConversationHistory() {
        const chatList = document.getElementById('chat-list');
        if (!chatList) return;
        
        chatList.innerHTML = '';
        
        if (this.conversationHistory.length === 0) {
            chatList.innerHTML = '<div class="chat-item-preview">No conversations yet</div>';
            return;
        }
        
        this.conversationHistory.forEach(conversation => {
            const chatItem = document.createElement('div');
            chatItem.className = 'chat-item';
            
            // Mark active conversation
            if (conversation.id === this.currentConversationId) {
                chatItem.classList.add('active');
            }
            
            const preview = conversation.messages.length > 1 ? 
                conversation.messages[1].content.substring(0, 50) + '...' : 
                'No messages';
            
            chatItem.innerHTML = `
                <div class="chat-item-content" onclick="app.loadConversation('${conversation.id}')">
                    <div class="chat-item-title">${conversation.title}</div>
                    <div class="chat-item-preview">${preview}</div>
                </div>
                <button class="chat-item-delete" onclick="event.stopPropagation(); app.deleteConversation('${conversation.id}')" title="Konuşmayı sil">
                    <i class="fas fa-trash"></i>
                </button>
            `;
            
            chatList.appendChild(chatItem);
        });
    }
    
    loadConversation(conversationId) {
        const conversation = this.conversationHistory.find(c => c.id === conversationId);
        if (!conversation) return;
        
        this.currentConversation = [...conversation.messages];
        this.currentConversationId = conversationId; // Set current conversation ID
        this.hideWelcomeMessage();
        this.renderMessages();
        
        // Close sidebar on mobile
        if (window.innerWidth <= 1024) {
            this.toggleSidebar();
        }
    }
    
    async deleteConversation(conversationId) {
        const result = await Swal.fire({
            title: 'Konuşmayı Sil',
            text: 'Bu konuşmayı silmek istediğinize emin misiniz?',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Evet, Sil',
            cancelButtonText: 'İptal',
            background: 'var(--gradient-card)',
            color: 'var(--text-primary)',
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#64748b',
            customClass: {
                popup: 'swal-dark-theme'
            }
        });
        
        if (result.isConfirmed) {
            // Remove from history
            this.conversationHistory = this.conversationHistory.filter(c => c.id !== conversationId);
            
            // Update localStorage
            localStorage.setItem('deepspek-history', JSON.stringify(this.conversationHistory));
            
            // Re-render history
            this.renderConversationHistory();
            
            // If currently viewing this conversation, start a new one
            if (this.currentConversationId === conversationId) {
                this.startNewConversation();
            }
            
            // Success message with SweetAlert2
            await Swal.fire({
                title: 'Silindi!',
                text: 'Konuşma başarıyla silindi',
                icon: 'success',
                timer: 2000,
                showConfirmButton: false,
                background: 'var(--gradient-card)',
                color: 'var(--text-primary)',
                customClass: {
                    popup: 'swal-dark-theme'
                }
            });
        }
    }
    
    
    // Utility functions
    insertSuggestion(suggestion) {
        const messageInput = document.getElementById('message-input');
        if (messageInput) {
            messageInput.value = suggestion;
            messageInput.focus();
            this.handleInputChange({ target: messageInput });
        }
    }
    
    copyMessage(button) {
        const messageContent = button.closest('.message-content').querySelector('.message-text');
        const text = messageContent.textContent;
        
        navigator.clipboard.writeText(text).then(() => {
            this.showNotification('Message copied to clipboard!', 'success');
        }).catch(() => {
            // Fallback for older browsers
            const textarea = document.createElement('textarea');
            textarea.value = text;
            document.body.appendChild(textarea);
            textarea.select();
            document.execCommand('copy');
            document.body.removeChild(textarea);
            
            this.showNotification('Message copied to clipboard!', 'success');
        });
    }
    
    async regenerateResponse(button) {
        const messageElement = button.closest('.message');
        const messageIndex = Array.from(messageElement.parentElement.children).indexOf(messageElement);
        
        if (messageIndex > 0) {
            // Remove the AI response and any subsequent messages
            this.currentConversation = this.currentConversation.slice(0, messageIndex);
            
            // Get the last user message
            const lastUserMessage = this.currentConversation[this.currentConversation.length - 1];
            
            if (lastUserMessage && lastUserMessage.role === 'user') {
                // Remove the message from DOM
                messageElement.remove();
                
                // Regenerate response
                this.showTypingIndicator();
                
                try {
                    const aiResponse = await this.callAI(lastUserMessage.content);
                    this.hideTypingIndicator();
                    
                    const aiMessage = {
                        role: 'assistant',
                        content: aiResponse,
                        timestamp: new Date().toISOString()
                    };
                    
                    this.currentConversation.push(aiMessage);
                    this.renderMessage(aiMessage);
                    this.saveConversation();
                    
                } catch (error) {
                    console.error('Error regenerating response:', error);
                    this.hideTypingIndicator();
                    this.showErrorMessage('Failed to regenerate response. Please try again.');
                }
            }
        }
    }
    
    showNotification(message, type = 'info') {
        const Toast = Swal.mixin({
            toast: true,
            position: 'top-end',
            showConfirmButton: false,
            timer: 3000,
            timerProgressBar: true,
            background: 'var(--gradient-card)',
            color: 'var(--text-primary)',
            customClass: {
                popup: 'swal-dark-theme'
            },
            didOpen: (toast) => {
                toast.addEventListener('mouseenter', Swal.stopTimer);
                toast.addEventListener('mouseleave', Swal.resumeTimer);
            }
        });
        
        const iconType = type === 'success' ? 'success' : type === 'error' ? 'error' : 'info';
        
        Toast.fire({
            icon: iconType,
            title: message
        });
    }
    
    handleResize() {
        // Handle responsive behavior
        const sidebar = document.getElementById('sidebar');
        if (window.innerWidth > 1024 && sidebar) {
            sidebar.classList.remove('collapsed');
        }
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.app = new AIAssistant();
});

// SweetAlert2 handles all notifications and animations now
