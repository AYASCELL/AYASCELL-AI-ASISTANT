<?php
/**
 * DeepSpek AI API Handler
 * 
 * This script handles communication between the frontend and DeepSpek API
 * It provides secure API key management and request processing
 */

// Define API access constant and load configuration
define('API_ACCESS', true);
require_once __DIR__ . '/config.php';

// Error reporting is handled by config.php based on environment

// Set content type to JSON
header('Content-Type: application/json');

// Set CORS headers based on configuration
$allowedOrigins = CORS_ALLOWED_ORIGINS;
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (in_array($origin, $allowedOrigins) || in_array('*', $allowedOrigins)) {
    header('Access-Control-Allow-Origin: ' . ($origin ?: '*'));
}
header('Access-Control-Allow-Methods: ' . implode(', ', CORS_ALLOWED_METHODS));
header('Access-Control-Allow-Headers: ' . implode(', ', CORS_ALLOWED_HEADERS));

// Handle preflight OPTIONS request
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Only allow POST requests
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed. Only POST requests are accepted.']);
    exit();
}

// Rate limiting configuration
$rateLimit = [
    'requests_per_minute' => RATE_LIMIT_REQUESTS_PER_MINUTE,
    'requests_per_hour' => RATE_LIMIT_REQUESTS_PER_HOUR,
    'storage_file' => RATE_LIMIT_FILE
];

/**
 * Simple rate limiting function
 */
function checkRateLimit($clientIP, $config) {
    $storageFile = $config['storage_file'];
    $currentTime = time();
    
    // Load existing rate limit data
    $data = [];
    if (file_exists($storageFile)) {
        $data = json_decode(file_get_contents($storageFile), true) ?: [];
    }
    
    // Clean old entries (older than 1 hour)
    $data = array_filter($data, function($entry) use ($currentTime) {
        return $currentTime - $entry['timestamp'] < 3600;
    });
    
    // Count requests for this IP
    $recentRequests = array_filter($data, function($entry) use ($clientIP, $currentTime) {
        return $entry['ip'] === $clientIP && $currentTime - $entry['timestamp'] < 3600;
    });
    
    $requestsLastHour = count($recentRequests);
    
    // Count requests in last minute
    $requestsLastMinute = count(array_filter($recentRequests, function($entry) use ($currentTime) {
        return $currentTime - $entry['timestamp'] < 60;
    }));
    
    // Check limits
    if ($requestsLastMinute >= $config['requests_per_minute']) {
        return ['allowed' => false, 'reason' => 'Rate limit exceeded: too many requests per minute'];
    }
    
    if ($requestsLastHour >= $config['requests_per_hour']) {
        return ['allowed' => false, 'reason' => 'Rate limit exceeded: too many requests per hour'];
    }
    
    // Add current request
    $data[] = [
        'ip' => $clientIP,
        'timestamp' => $currentTime
    ];
    
    // Save data
    file_put_contents($storageFile, json_encode($data, JSON_PRETTY_PRINT));
    
    return ['allowed' => true];
}

/**
 * Validate and sanitize input data
 */
function validateInput($data) {
    $errors = [];
    
    // Check if data is valid JSON
    if (!is_array($data)) {
        $errors[] = 'Invalid JSON data';
        return $errors;
    }
    
    // API key is now handled server-side, no need to validate from client
    
    if (!isset($data['messages']) || !is_array($data['messages'])) {
        $errors[] = 'Messages array is required';
    } else {
        // Validate messages structure
        foreach ($data['messages'] as $index => $message) {
            if (!is_array($message)) {
                $errors[] = "Message at index {$index} must be an object";
                continue;
            }
            
            if (!isset($message['role']) || !in_array($message['role'], ['user', 'assistant', 'system'])) {
                $errors[] = "Invalid role for message at index {$index}";
            }
            
            if (!isset($message['content']) || !is_string($message['content'])) {
                $errors[] = "Invalid content for message at index {$index}";
            }
            
            // Limit message content length
            if (isset($message['content']) && strlen($message['content']) > 50000) {
                $errors[] = "Message content at index {$index} is too long (max 50,000 characters)";
            }
        }
    }
    
    // Validate optional parameters
    if (isset($data['temperature'])) {
        $temp = floatval($data['temperature']);
        if ($temp < 0 || $temp > 2) {
            $errors[] = 'Temperature must be between 0 and 2';
        }
    }
    
    if (isset($data['max_tokens'])) {
        $maxTokens = intval($data['max_tokens']);
        if ($maxTokens < 1 || $maxTokens > 8192) {
            $errors[] = 'Max tokens must be between 1 and 8192';
        }
    }
    
    return $errors;
}

/**
 * Make request to DeepSpek API
 */
function callGeminiAPI($data) {
    // Use Google Gemini API endpoint with API key as URL parameter
    $apiUrl = GEMINI_API_URL . '?key=' . GEMINI_API_KEY;
    
    // Convert OpenAI-style messages to Gemini format
    $contents = [];
    foreach ($data['messages'] as $message) {
        if ($message['role'] === 'system') {
            // System messages are handled differently in Gemini
            continue;
        }
        
        $role = $message['role'] === 'assistant' ? 'model' : 'user';
        $contents[] = [
            'role' => $role,
            'parts' => [[
                'text' => $message['content']
            ]]
        ];
    }
    
    // Prepare Gemini request data
    $requestData = [
        'contents' => $contents,
        'generationConfig' => [
            'temperature' => isset($data['temperature']) ? floatval($data['temperature']) : 0.7,
            'maxOutputTokens' => isset($data['max_tokens']) ? intval($data['max_tokens']) : 2048,
            'topP' => 0.95,
            'topK' => 64
        ]
    ];
    
    // Prepare headers (no Authorization needed, key is in URL)
    $headers = [
        'Content-Type: application/json',
        'User-Agent: Gemini-WebClient/1.0'
    ];
    
    // Initialize cURL
    $ch = curl_init();
    
    // Set cURL options
    curl_setopt_array($ch, [
        CURLOPT_URL => $apiUrl,
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => json_encode($requestData),
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER => $headers,
        CURLOPT_TIMEOUT => API_TIMEOUT,
        CURLOPT_CONNECTTIMEOUT => API_CONNECT_TIMEOUT,
        CURLOPT_SSL_VERIFYPEER => true,
        CURLOPT_SSL_VERIFYHOST => 2,
        CURLOPT_FOLLOWLOCATION => false,
        CURLOPT_MAXREDIRS => 0,
        CURLOPT_HTTP_VERSION => CURL_HTTP_VERSION_1_1
    ]);
    
    // Execute request
    $response = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $error = curl_error($ch);
    
    curl_close($ch);
    
    // Handle cURL errors
    if ($response === false || !empty($error)) {
        throw new Exception('Network error: ' . $error);
    }
    
    // Parse response
    $responseData = json_decode($response, true);
    
    if ($responseData === null) {
        throw new Exception('Invalid JSON response from API');
    }
    
    // Handle API errors
    if ($httpCode !== 200) {
        $errorMessage = isset($responseData['error']['message']) 
            ? $responseData['error']['message'] 
            : (isset($responseData['message']) ? $responseData['message'] : 'Unknown API error');
        
        // If insufficient balance, provide a helpful mock response for testing
        if ($httpCode === 402 || strpos($errorMessage, 'Insufficient Balance') !== false) {
            return [
                'choices' => [[
                    'message' => [
                        'content' => '🤖 **Test Modu Aktif** - API bakiyeniz tükenmiş, bu sahte bir yanıttır.\n\n' .
                                   'Gerçek DeepSeek AI yanıtları almak için platform.deepseek.com adresinden hesabınıza kredi eklemeniz gerekiyor.\n\n' .
                                   'Bu arada sistem test edilebilir durumda - arayüz tamamen çalışıyor! 😊'
                    ]
                ]],
                'usage' => ['total_tokens' => 50],
                'model' => GEMINI_MODEL
            ];
        }
        
        throw new Exception('API Error (HTTP ' . $httpCode . '): ' . $errorMessage);
    }
    
    return $responseData;
}

/**
 * Extract response content from API response
 */
function extractResponseContent($apiResponse) {
    // Handle Gemini API response structure
    if (isset($apiResponse['candidates'][0]['content']['parts'][0]['text'])) {
        return $apiResponse['candidates'][0]['content']['parts'][0]['text'];
    } elseif (isset($apiResponse['choices'][0]['message']['content'])) {
        return $apiResponse['choices'][0]['message']['content'];
    } elseif (isset($apiResponse['response'])) {
        return $apiResponse['response'];
    } elseif (isset($apiResponse['content'])) {
        return $apiResponse['content'];
    } elseif (isset($apiResponse['text'])) {
        return $apiResponse['text'];
    } else {
        throw new Exception('Unable to extract response content from API response');
    }
}

/**
 * Log request for monitoring (optional)
 */
function logRequest($clientIP, $messageCount, $success, $error = null) {
    $logFile = API_LOG_FILE;
    $timestamp = date('Y-m-d H:i:s');
    $status = $success ? 'SUCCESS' : 'ERROR';
    $errorInfo = $error ? ' - ' . $error : '';
    
    $logEntry = "[{$timestamp}] {$clientIP} - {$messageCount} messages - {$status}{$errorInfo}\n";
    
    // Append to log file
    file_put_contents($logFile, $logEntry, FILE_APPEND | LOCK_EX);
}

// Main execution starts here
try {
    // Get client IP for rate limiting
    $clientIP = $_SERVER['HTTP_X_FORWARDED_FOR'] ?? $_SERVER['HTTP_X_REAL_IP'] ?? $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    
    // Check rate limit
    $rateLimitResult = checkRateLimit($clientIP, $rateLimit);
    if (!$rateLimitResult['allowed']) {
        http_response_code(429);
        echo json_encode([
            'error' => $rateLimitResult['reason'],
            'retry_after' => 60
        ]);
        logRequest($clientIP, 0, false, $rateLimitResult['reason']);
        exit();
    }
    
    // Read and decode input data
    $rawInput = file_get_contents('php://input');
    $inputData = json_decode($rawInput, true);
    
    if ($inputData === null) {
        http_response_code(400);
        echo json_encode(['error' => 'Invalid JSON in request body']);
        logRequest($clientIP, 0, false, 'Invalid JSON');
        exit();
    }
    
    // Validate input
    $validationErrors = validateInput($inputData);
    if (!empty($validationErrors)) {
        http_response_code(400);
        echo json_encode([
            'error' => 'Validation failed',
            'details' => $validationErrors
        ]);
        logRequest($clientIP, 0, false, 'Validation failed: ' . implode(', ', $validationErrors));
        exit();
    }
    
    // Call Google Gemini API
    $apiResponse = callGeminiAPI($inputData);
    
    // Extract response content
    $responseContent = extractResponseContent($apiResponse);
    
    // Return successful response
    $response = [
        'success' => true,
        'response' => $responseContent,
        'usage' => $apiResponse['usage'] ?? null, // Include token usage if available
        'model' => $apiResponse['model'] ?? null  // Include model info if available
    ];
    
    echo json_encode($response, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    
    // Log successful request
    $messageCount = count($inputData['messages']);
    logRequest($clientIP, $messageCount, true);
    
} catch (Exception $e) {
    // Handle errors
    $errorMessage = $e->getMessage();
    
    // Don't expose sensitive information in production
    $isProduction = !in_array($_SERVER['HTTP_HOST'] ?? '', ['localhost', '127.0.0.1', '::1']);
    
    if ($isProduction) {
        // Generic error message for production
        $publicError = 'An error occurred while processing your request. Please try again later.';
        
        // Log the actual error
        error_log('DeepSpek API Error: ' . $errorMessage);
    } else {
        $publicError = $errorMessage;
    }
    
    http_response_code(500);
    echo json_encode([
        'error' => $publicError,
        'timestamp' => date('c')
    ]);
    
    // Log error
    logRequest($clientIP, $inputData['messages'] ? count($inputData['messages']) : 0, false, $errorMessage);
}
?>
