$API_URL = "https://gulct2sx5sdcwl4kuwxdqbmmem0ewtyg.lambda-url.us-east-1.on.aws"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Testing Invoice Processor API" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Test 1: Health Check
Write-Host "1. Testing Health Endpoint..." -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "$API_URL/health" -Method Get
    Write-Host "   Status: $($response.status)" -ForegroundColor Green
    Write-Host "   Timestamp: $($response.timestamp)" -ForegroundColor Green
} catch {
    Write-Host "   ERROR: $_" -ForegroundColor Red
}

Write-Host ""

# Test 2: Get All Invoices (should be empty initially)
Write-Host "2. Testing Get All Invoices..." -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "$API_URL/api/invoices" -Method Get
    Write-Host "   Success: $($response.success)" -ForegroundColor Green
    Write-Host "   Total Invoices: $($response.data.Count)" -ForegroundColor Green
} catch {
    Write-Host "   ERROR: $_" -ForegroundColor Red
}

Write-Host ""

# Test 3: Get Statistics
Write-Host "3. Testing Statistics Endpoint..." -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "$API_URL/api/statistics" -Method Get
    Write-Host "   Success: $($response.success)" -ForegroundColor Green
    Write-Host "   Total Invoices: $($response.data.basic.totalInvoices)" -ForegroundColor Green
    Write-Host "   Total Amount: $($response.data.basic.totalAmount)" -ForegroundColor Green
} catch {
    Write-Host "   ERROR: $_" -ForegroundColor Red
}

Write-Host ""

# Test 4: Get Dashboard
Write-Host "4. Testing Dashboard Endpoint..." -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "$API_URL/api/dashboard" -Method Get
    Write-Host "   Success: $($response.success)" -ForegroundColor Green
    Write-Host "   Total Invoices: $($response.data.totalInvoices)" -ForegroundColor Green
    Write-Host "   Total Amount: $($response.data.totalAmount)" -ForegroundColor Green
} catch {
    Write-Host "   ERROR: $_" -ForegroundColor Red
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "API Tests Completed!" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "To test invoice upload:" -ForegroundColor Yellow
Write-Host "  1. Open test-upload.html in your browser" -ForegroundColor White
Write-Host "  2. Upload a PDF or image invoice" -ForegroundColor White
Write-Host "  3. Wait 10-30 seconds for processing" -ForegroundColor White
Write-Host ""
Write-Host "Frontend running at: http://localhost:5173" -ForegroundColor Cyan
