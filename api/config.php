<?php
/**
 * Configuration file for DeepSpek AI Assistant
 * 
 * This file contains configuration settings for the API handler
 * Make sure to keep this file secure and never commit API keys to version control
 */

// Prevent direct access
if (!defined('API_ACCESS')) {
    die('Direct access not allowed');
}

// API Configuration - Google Gemini
define('GEMINI_API_URL', 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent');
define('GEMINI_MODEL', 'gemini-1.5-flash-latest');
define('GEMINI_API_KEY', 'AIzaSyAuUd_xvu6cw1g1bVe94g60By93Z8GLQrY');
define('API_TIMEOUT', 60);
define('API_CONNECT_TIMEOUT', 10);

// Rate Limiting
define('RATE_LIMIT_REQUESTS_PER_MINUTE', 60);
define('RATE_LIMIT_REQUESTS_PER_HOUR', 1000);

// File paths
define('RATE_LIMIT_FILE', __DIR__ . '/rate_limit.json');
define('API_LOG_FILE', __DIR__ . '/api_log.txt');

// Security settings
define('MAX_MESSAGE_LENGTH', 50000);
define('MAX_TOKENS_LIMIT', 8192);
define('MIN_TOKENS_LIMIT', 1);

// CORS settings
define('CORS_ALLOWED_ORIGINS', ['http://localhost:8000', 'http://localhost', 'http://127.0.0.1:8000', 'http://127.0.0.1']);
define('CORS_ALLOWED_METHODS', ['POST', 'OPTIONS']);
define('CORS_ALLOWED_HEADERS', ['Content-Type', 'Authorization']);

// Environment detection
define('IS_PRODUCTION', !in_array($_SERVER['HTTP_HOST'] ?? '', ['localhost', '127.0.0.1', '::1']));

// Error reporting
if (IS_PRODUCTION) {
    error_reporting(0);
    ini_set('display_errors', 0);
    ini_set('log_errors', 1);
    ini_set('error_log', __DIR__ . '/error.log');
} else {
    error_reporting(E_ALL);
    ini_set('display_errors', 1);
}

// Default settings
$defaultSettings = [
    'temperature' => 0.7,
    'max_tokens' => 2048,
    'top_p' => 1.0,
    'frequency_penalty' => 0.0,
    'presence_penalty' => 0.0
];

// Supported file types for upload
$supportedFileTypes = [
    'text' => ['txt', 'md', 'json', 'xml', 'csv'],
    'documents' => ['pdf', 'doc', 'docx'],
    'images' => ['jpg', 'jpeg', 'png', 'gif', 'webp'],
    'code' => ['js', 'php', 'py', 'html', 'css', 'sql']
];

// Maximum file size (in bytes) - 10MB
define('MAX_FILE_SIZE', 10 * 1024 * 1024);
?>
