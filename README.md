# AYASCELL AI ASISTANT
AI chat assistant with professional code formatting powered by Monaco Editor (VS Code engine)




⭐⭐ EN ⭐⭐

# 🤖 AI Assistant

AI chat app with professional code formatting.

![Demo](https://img.shields.io/badge/Demo-Live-green) ![Monaco](https://img.shields.io/badge/Monaco-Editor-blue) ![AI](https://img.shields.io/badge/AI-Gemini-gold)

## What it does

- Chat with AI (Google Gemini)
- Automatically formats messy code 
- Uses Monaco Editor (same as VS Code)
- Dark theme, mobile friendly

## Setup

1. Clone this repo
2. Add your Gemini API key to `api/config.php`
3. Open `index.html` in browser

## Features

✅ Professional code formatting  
✅ 10+ programming languages  
✅ Auto-detect code in AI responses  
✅ Copy formatted code  
✅ Dark theme

### 📁 File Support
- Drag & drop file uploads
- Multiple file type support (text, images, documents)
- File preview functionality
- 10MB file size limit

### 🎤 Voice Features
- Speech-to-text input
- Voice recording with visual feedback
- Cross-browser speech recognition support

### 🛡️ Security & Performance
- Rate limiting protection
- Input validation and sanitization
- Secure API key handling
- Error handling and logging
- CORS protection

## Installation

### Requirements
- PHP 7.4 or higher
- Web server (Apache, Nginx, or built-in PHP server)
- cURL extension enabled
- Modern web browser

### Setup Steps

1. **Clone or download the project**
   ```bash
   git clone <https://github.com/AYASCELL/AYASCELL-AI-ASISTANT.git>
   cd AYASCELL-AI-ASISTANT
   ```

2. **Configure API settings**
   - Edit `api/deepspek.php` line 155 to set the correct DeepSpek API endpoint
   - Update the model name on line 159 if needed

3. **Set permissions** (Linux/Mac)
   ```bash
   chmod 755 api/
   chmod 666 api/rate_limit.json api/api_log.txt
   ```

4. **Start web server**
   
   **Using PHP built-in server:**
   ```bash
   php -S localhost:8000
   ```
   
   **Using Apache/Nginx:**
   - Configure your web server to serve the project directory
   - Ensure PHP is properly configured

5. **Access the application**
   - Open your browser and navigate to `http://localhost:8000`
   - Click the settings button to configure your DeepSpek API key

## Configuration

### API Configuration
Edit `api/config.php` to customize:
- API endpoints and models
- Rate limiting settings
- File upload limits
- CORS settings
- Security parameters

### Frontend Settings
The application stores settings in browser localStorage:
- API key (encrypted in localStorage)
- Temperature and token limits
- UI preferences
- Conversation history

### Rate Limiting
Default limits (can be modified in `api/config.php`):
- 60 requests per minute per IP
- 1000 requests per hour per IP

## Usage

### Basic Chat
1. Enter your DeepSpek API key in Settings
2. Type your message in the input area
3. Press Enter or click Send
4. View AI responses in real-time

### Advanced Features

**File Upload:**
- Click the paperclip icon or drag files into the chat
- Supported formats: text, PDF, images, documents
- Files are processed and included in the conversation

**Voice Input:**
- Click the microphone icon to start recording
- Speak your message clearly
- Click again to stop and convert to text

**Conversation Management:**
- Create new conversations with the "+" button
- Access conversation history in the sidebar
- Export conversations as JSON files
- Clear current chat when needed

**Settings Panel:**
- Configure API key and model parameters
- Adjust temperature (creativity) and max tokens
- Enable/disable sound effects and auto-scroll
- Manage conversation history settings

## Customization

### Styling
- Main styles: `assets/css/style.css`
- Color scheme based on CSS custom properties
- Responsive breakpoints for mobile/tablet/desktop
- Easy theme customization through CSS variables

### Logo Customization
The diamond logo can be customized by modifying:
- Logo letter in HTML (currently "A")
- Diamond size and colors in CSS
- Gradient effects and shadows

### API Integration
To use with different AI providers:
1. Modify `api/deepspek.php` function `callDeepSpekAPI()`
2. Update API endpoint, headers, and request format
3. Adjust response parsing in `extractResponseContent()`

## File Structure

```
deepspek-ai-assistant/
├── index.html              # Main application page
├── README.md              # This file
├── assets/
│   ├── css/
│   │   └── style.css      # Main stylesheet
│   ├── js/
│   │   └── app.js         # Application JavaScript
│   └── images/            # Static images
├── api/
│   ├── deepspek.php       # Main API handler
│   ├── config.php         # Configuration settings
│   ├── rate_limit.json    # Rate limiting data
│   └── api_log.txt        # Request logs
```

## Security Considerations

### Production Deployment
1. **Environment Configuration**
   - Set `IS_PRODUCTION` to true in config.php
   - Disable error display and enable logging
   - Use HTTPS only

2. **API Key Security**
   - Never commit API keys to version control
   - Use environment variables for sensitive data
   - Implement proper key rotation

3. **Server Security**
   - Keep PHP and server software updated
   - Configure proper file permissions
   - Use a web application firewall (WAF)

4. **Rate Limiting**
   - Adjust limits based on your API quotas
   - Monitor logs for abuse patterns
   - Implement IP blocking if needed

## Troubleshooting

### Common Issues

**API Key Not Working:**
- Verify the key is correctly entered in Settings
- Check API endpoint URL in `deepspek.php`
- Review browser console for error messages

**File Upload Issues:**
- Check file size (max 10MB)
- Verify file type is supported
- Ensure proper server permissions

**Speech Recognition Not Working:**
- Use HTTPS (required for speech API)
- Check browser compatibility
- Enable microphone permissions

**Conversation Not Saving:**
- Enable "Save History" in Settings
- Check browser localStorage availability
- Clear browser cache if needed

### Debug Mode
For development, the application provides:
- Console logging for all major operations
- Detailed error messages
- API request/response logging
- Rate limiting status

## Browser Compatibility

- Chrome 80+ (recommended)
- Firefox 75+
- Safari 13+
- Edge 80+

### Required Features
- ES6+ JavaScript support
- CSS Grid and Flexbox
- Web Speech API (for voice features)
- LocalStorage API
- Fetch API

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

### Code Style
- Use consistent indentation (2 spaces)
- Follow semantic HTML structure
- Use CSS custom properties for theming
- Write clear, commented JavaScript
- Follow PHP PSR standards

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Support

For support, please:
1. Check this README for solutions
2. Review the browser console for errors
3. Check the API logs for debugging
4. Open an issue with detailed error information

## Version History

- **v1.0.0** - Initial release with full feature set
- **v1.1.0** - Enhanced file upload and voice features
- **v1.2.0** - Improved security and rate limiting
- **v1.3.0** - Mobile optimization and accessibility improvements

## Tech

HTML, CSS, JavaScript, Monaco Editor, Google Gemini API

---

Made by **AYASCELL** • Give it a ⭐
