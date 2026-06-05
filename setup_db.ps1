$psql = "C:\Program Files\PostgreSQL\18\bin\psql.exe"
$schemaFile = "C:\Users\User\Downloads\epiwatch-fullstack\epiwatch\database\schema.sql"
$seedFile = "C:\Users\User\Downloads\epiwatch-fullstack\epiwatch\database\seed.sql"
$pgHba = "C:\Program Files\PostgreSQL\18\data\pg_hba.conf"
$logFile = "C:\Users\User\Downloads\epiwatch-fullstack\epiwatch\db_setup_log.txt"

"=== EpiWatch DB Setup $(Get-Date) ===" | Out-File $logFile

try {
    # Step 1: Set pg_hba.conf to trust FIRST, then restart
    "Step 1: Setting pg_hba.conf to trust..." | Tee-Object -Append $logFile
    $content = Get-Content $pgHba -Raw
    $content = $content -replace 'host\s+all\s+all\s+127\.0\.0\.1/32\s+scram-sha-256', 'host    all             all             127.0.0.1/32            trust'
    $content = $content -replace 'host\s+all\s+all\s+::1/128\s+scram-sha-256', 'host    all             all             ::1/128                 trust'
    Set-Content -Path $pgHba -Value $content -NoNewline
    "pg_hba.conf set to trust." | Tee-Object -Append $logFile

    # Step 2: Restart PostgreSQL to pick up trust auth
    "Step 2: Restarting PostgreSQL with trust auth..." | Tee-Object -Append $logFile
    Restart-Service -Name "postgresql-x64-18" -Force
    Start-Sleep -Seconds 5
    "PostgreSQL restarted." | Tee-Object -Append $logFile

    # Step 3: Test connection
    "Step 3: Testing connection..." | Tee-Object -Append $logFile
    $test = & $psql -U postgres --no-password -c "SELECT 1 AS test;" 2>&1
    "$test" | Tee-Object -Append $logFile

    # Step 4: Create user
    "Step 4: Creating user..." | Tee-Object -Append $logFile
    $out = & $psql -U postgres --no-password -c "DO `$`$BEGIN IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname='epiwatch_user') THEN CREATE ROLE epiwatch_user WITH LOGIN PASSWORD 'epiwatch_pass'; END IF; END`$`$;" 2>&1
    "$out" | Tee-Object -Append $logFile

    # Step 5: Create database  
    "Step 5: Creating database..." | Tee-Object -Append $logFile
    $dbCheck = & $psql -U postgres --no-password -t -c "SELECT 1 FROM pg_database WHERE datname='epiwatch_db';" 2>&1
    if ("$dbCheck" -match "1") {
        "Database already exists, dropping and recreating..." | Tee-Object -Append $logFile
        $out = & $psql -U postgres --no-password -c "DROP DATABASE epiwatch_db;" 2>&1
        "$out" | Tee-Object -Append $logFile
    }
    $out = & $psql -U postgres --no-password -c "CREATE DATABASE epiwatch_db OWNER epiwatch_user;" 2>&1
    "$out" | Tee-Object -Append $logFile
    $out = & $psql -U postgres --no-password -c "GRANT ALL PRIVILEGES ON DATABASE epiwatch_db TO epiwatch_user;" 2>&1
    "$out" | Tee-Object -Append $logFile
    $out = & $psql -U postgres --no-password -d epiwatch_db -c "GRANT ALL ON SCHEMA public TO epiwatch_user;" 2>&1
    "$out" | Tee-Object -Append $logFile

    # Step 6: Run schema
    "Step 6: Running schema.sql..." | Tee-Object -Append $logFile
    $out = & $psql -U epiwatch_user --no-password -d epiwatch_db -f $schemaFile 2>&1
    "$out" | Tee-Object -Append $logFile

    # Step 7: Run seed
    "Step 7: Running seed.sql..." | Tee-Object -Append $logFile
    $out = & $psql -U epiwatch_user --no-password -d epiwatch_db -f $seedFile 2>&1
    "$out" | Tee-Object -Append $logFile

    # Step 8: Set password properly with scram-sha-256
    "Step 8: Setting user password..." | Tee-Object -Append $logFile
    $out = & $psql -U postgres --no-password -c "ALTER ROLE epiwatch_user WITH PASSWORD 'epiwatch_pass';" 2>&1
    "$out" | Tee-Object -Append $logFile

    # Step 9: Restore pg_hba.conf to scram-sha-256 and restart
    "Step 9: Restoring scram-sha-256 auth..." | Tee-Object -Append $logFile
    $content = Get-Content $pgHba -Raw
    $content = $content -replace 'host\s+all\s+all\s+127\.0\.0\.1/32\s+trust', 'host    all             all             127.0.0.1/32            scram-sha-256'
    $content = $content -replace 'host\s+all\s+all\s+::1/128\s+trust', 'host    all             all             ::1/128                 scram-sha-256'
    Set-Content -Path $pgHba -Value $content -NoNewline
    
    Restart-Service -Name "postgresql-x64-18" -Force
    Start-Sleep -Seconds 4
    "PostgreSQL restarted with scram-sha-256." | Tee-Object -Append $logFile

    # Step 10: Verify connection with password
    "Step 10: Verifying auth with password..." | Tee-Object -Append $logFile
    $env:PGPASSWORD = 'epiwatch_pass'
    $verify = & $psql -U epiwatch_user -d epiwatch_db --no-password -c "SELECT count(*) FROM users;" 2>&1
    "$verify" | Tee-Object -Append $logFile

    "=== ALL DONE ===" | Tee-Object -Append $logFile
} catch {
    "FATAL ERROR: $_" | Tee-Object -Append $logFile
}
