# AI Agent Instructions for KuCun2 Inventory Management System

## Project Overview
KuCun2 is a Spring Boot-based inventory management system with a web frontend. Key components:
- Backend: Java Spring Boot REST API with JPA/Hibernate for data persistence
- Frontend: HTML/JavaScript web interface with jQuery and Bootstrap 5.3.0
- Database: MySQL for data storage
- Core Functionality: Order management, inventory tracking, material management

## Architecture Patterns

### Backend Structure
- `com.kucun.controller.*`: REST endpoints (`/app`, `/users`, `/api/wechat`, etc.)
- `com.kucun.Service.*`: Business logic services including:
  - `AppService`: Generic CRUD operations
  - `EntityDependencyService`: Relationship management
  - `DynamicRepositoryService`: Repository orchestration
- `com.kucun.data.entity.*`: JPA entity models
- `com.kucun.dataDo.*`: Repository interfaces extending `CustomRepository`

### Key Design Patterns
1. Dynamic Repository Pattern (`DynamicRepositoryService.java`):
   ```java
   @Service
   public class DynamicRepositoryService {
       private Map<String, CustomRepository<?, ?>> repositoryMap;        // Name -> Repository
       private Map<Class<?>, CustomRepository<?, ?>> classRepositoryMap; // Class -> Repository
   }
   ```
   - Centralized repository management with runtime mapping
   - Automatic repository discovery via Spring's ApplicationContext
   - Generic CRUD operations through `AppService`

2. Frontend Component Structure:
   - Main pages in `src/main/webapp/main/`
   - Shared JS dependencies managed in `jsyilai.js`
   - Components follow `[pagename].html` + `[pagename].js` pattern

## Development Workflows

### Building & Running
1. Build with Maven:
   ```
   mvn clean package
   ```
2. Run Spring Boot application:
   ```
   java -jar target/KuCun2-0.0.1-SNAPSHOT.jar
   ```

### Database Integration
- MySQL 5.6 compatible configuration in `application.properties`
- JPA auto-schema update enabled (`spring.jpa.hibernate.ddl-auto=update`)
- Entity changes automatically reflect in database schema

## Common Patterns & Conventions

### API Response Format
Use `Information` class for standardized responses:
```java
Information.NewSuccess(data)  // Success response
Information.Newfail(code, message, data)  // Error response
```

### Entity Structure
- All entities should extend `EntityBasis` for common fields
- Use JPA annotations for database mapping
- Repository interfaces extend `CustomRepository` for dynamic repository support

### Frontend Architecture
- Data Management:
  ```js
  class DataManager {
    // Central frontend state management
    async addEntity(entity, data)     // Create entities
    async updateEntity(entity, data)   // Update entities
    async deleteEntity(entity, id)     // Delete entities
    async transactionalOperation(endpoint, data) // Complex operations
  }
  ```
- UI Components:
  - `modal-helper.js`: Reusable modal dialogs
  - `DataManager.js`: Frontend state management
  - Lazy loading via `LazyLoader.js`
- Static Resources:
  - Served from `spring.resources.static-locations=classpath:/jsp/`
  - Bootstrap 5.3.0 for styling
  - jQuery 3.2.1 for DOM manipulation

## Integration Points
1. WeChat Mini Program Integration:
   - Registration flow through `/api/wechat/register`
   - User management in `WechatUserController`

2. File Operations:
   - File downloads handled by `DownloadController`
   - Uses `FileSaver.js` for client-side file handling

## Critical Files
- `KuCunApplication.java`: Application entry point
- `AppController.java`: Main application endpoints
- `DynamicRepositoryService.java`: Core data access layer
- `index.html`: Main application UI entry
- `application.properties`: Configuration settings
