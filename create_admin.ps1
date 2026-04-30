# Script to create admin user for ERP system
Write-Host "Creating Admin User for ERP System..." -ForegroundColor Green

# Admin user data
$adminUser = @{
    name = "Admin"
    lastName = "User"
    email = "admin@store.com"
    password = "Admin123!"
    phone = "1234567890"
    role = "Admin"
}

# Convert to JSON
$jsonBody = $adminUser | ConvertTo-Json -Depth 3
Write-Host "User data: $jsonBody" -ForegroundColor Yellow

try {
    # Create the user
    Write-Host "Sending request to create admin user..." -ForegroundColor Cyan
    $response = Invoke-RestMethod -Uri "https://localhost:7258/Users" -Method POST -Body $jsonBody -ContentType "application/json" -SkipCertificateCheck
    
    Write-Host " Admin user created successfully!" -ForegroundColor Green
    Write-Host "Response: $($response | ConvertTo-Json -Depth 3)" -ForegroundColor White
    
} catch {
    Write-Host " Error: $($_.Exception.Message)" -ForegroundColor Red
    if ($_.Exception.Response) {
        $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
        $responseBody = $reader.ReadToEnd()
        Write-Host "Response body: $responseBody" -ForegroundColor Red
    }
}

Write-Host "
 Admin user setup complete!" -ForegroundColor Green
Write-Host "Login credentials:" -ForegroundColor Yellow
Write-Host "Email: admin@store.com" -ForegroundColor White
Write-Host "Password: Admin123!" -ForegroundColor White
