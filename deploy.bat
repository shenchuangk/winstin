@echo off
SETLOCAL

REM KuCun2 Deployment Script
ECHO =========================
ECHO KUCUN2 DEPLOYMENT SCRIPT 
ECHO =========================

REM Set variables
SET "TOMCAT_HOME=D:\myeclipse\apache-tomcat-9.0.110"
SET "WEBAPPS_DIR=%TOMCAT_HOME%\webapps"
SET "WAR_NAME=kucun.war"

REM 1. Check prerequisites
ECHO [1/5] Checking prerequisites...

REM Check if Maven is available
WHERE mvn > NUL 2>&1
IF %ERRORLEVEL% NEQ 0 (
    ECHO ERROR: Maven not found. Please ensure Maven is in your PATH.
    GOTO :END
)
ECHO Maven found.

REM Check if Tomcat directory exists
IF NOT EXIST "%TOMCAT_HOME%" (
    ECHO ERROR: Tomcat directory not found at %TOMCAT_HOME%
    GOTO :END
)
ECHO Tomcat directory found.

REM 2. Stop Tomcat if running
ECHO [2/5] Stopping Tomcat...
CALL "%TOMCAT_HOME%\bin\shutdown.bat"
ECHO Waiting for Tomcat to stop...
PING 127.0.0.1 -n 10 > NUL

REM 3. Clean old deployment
ECHO [3/5] Cleaning old deployment...
IF EXIST "%WEBAPPS_DIR%\%WAR_NAME%" (
    DEL /F /Q "%WEBAPPS_DIR%\%WAR_NAME%"
    ECHO Removed old war file.
)
IF EXIST "%WEBAPPS_DIR%\%WAR_NAME:~0,-4%" (
    RMDIR /S /Q "%WEBAPPS_DIR%\%WAR_NAME:~0,-4%"
    ECHO Removed old exploded directory.
)

REM 4. Build project
ECHO [4/5] Building project...
CALL mvn clean package -DskipTests
IF %ERRORLEVEL% NEQ 0 (
    ECHO ERROR: Maven build failed.
    GOTO :END
)
ECHO Maven build successful.

REM 5. Deploy to Tomcat
ECHO [5/5] Deploying to Tomcat...

REM Find the war file in target directory
SET "FOUND_WAR="
FOR %%F IN (target\*.war) DO (
    SET "FOUND_WAR=%%F"
    GOTO :FOUND_WAR
)

:FOUND_WAR
IF DEFINED FOUND_WAR (
    ECHO Found WAR file: %FOUND_WAR%
    ECHO Copying %FOUND_WAR% to %WEBAPPS_DIR%\%WAR_NAME%
    COPY /Y "%FOUND_WAR%" "%WEBAPPS_DIR%\%WAR_NAME%"
    IF %ERRORLEVEL% NEQ 0 (
        ECHO ERROR: Failed to copy WAR file to Tomcat.
        GOTO :END
    )
    ECHO WAR file deployed successfully.
    
    REM Start Tomcat
    ECHO Starting Tomcat...
    START /b "" "%TOMCAT_HOME%\bin\startup.bat"
    ECHO Tomcat started.
    
    ECHO =========================
    ECHO DEPLOYMENT COMPLETED
    ECHO =========================
    ECHO You can access the application at: http://localhost:8080/kucun
    ECHO Check Tomcat logs at: %TOMCAT_HOME%\logs\catalina.out
    
) ELSE (
    ECHO ERROR: No WAR file found in target directory.
    GOTO :END
)

:END
exit /b %ERRORLEVEL%