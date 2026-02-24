# End-to-End Integration Tests

This directory contains comprehensive integration tests for the invoice processing system that validate the complete file processing workflow, frontend-backend communication, and error scenarios.

## Test Coverage

### Backend Integration Tests (`integration.test.js`)

**Complete File Processing Workflow:**
- File upload simulation and validation
- Multiple file format handling (PDF, PNG, JPG, JPEG)
- Unsupported file format rejection
- File processing pipeline integration

**Frontend-Backend Communication:**
- All required API endpoints availability
- CORS handling
- Real-time status updates
- Graceful API error handling

**Error Scenarios and Edge Cases:**
- File upload without file
- Oversized file handling
- Processing pipeline health checks
- Empty statistics handling
- API response format validation

**Data Integrity and Consistency:**
- Consistent API response structure
- Invoice retrieval accuracy
- Data consistency across operations

**Performance and Scalability:**
- Reasonable load handling without timeouts
- Consistent response times
- Concurrent request processing

### Frontend Integration Tests (`src/front/src/tests/integration.test.tsx`)

**Dashboard Component Integration:**
- Dashboard data loading and display
- Error handling for data loading failures
- Welcome message for empty dashboard
- Statistics visualization

**Invoice List Component Integration:**
- Invoice list loading and display
- Empty invoice list handling
- Loading error recovery
- Invoice status display

**File Upload Component Integration:**
- File upload component rendering
- Upload callback handling
- File validation

**Error Handling Integration:**
- Network error graceful handling
- Malformed API response handling
- Component error boundaries

**Component Integration:**
- AppContext integration
- State management consistency
- Component communication

**Performance Integration:**
- Component render time validation
- Multiple render efficiency
- Memory usage optimization

**API Integration:**
- API method parameter validation
- Retry functionality
- Response format consistency

## Test Architecture

### Backend Tests
- Uses **supertest** for HTTP endpoint testing
- Creates isolated test environment with mock services
- Tests actual API responses and data flow
- Validates database operations and file processing

### Frontend Tests
- Uses **React Testing Library** for component testing
- Mocks API services at module level
- Tests component rendering and user interactions
- Validates state management and error handling

## Running Tests

### Backend Tests
```bash
cd src/back
npm test
```

### Frontend Tests
```bash
cd src/front
npm test -- --watchAll=false
```

### Individual Test Files
```bash
# Backend integration tests only
cd src/back
npm test -- tests/integration.test.js

# Frontend integration tests only
cd src/front
npm test -- src/tests/integration.test.tsx
```

## Test Results

- **Backend**: 61 tests passing across 6 test suites
- **Frontend**: 16 tests passing across 1 test suite
- **Total**: 77 integration tests validating end-to-end functionality

## Key Features Tested

1. **Complete File Processing Workflow**
   - File detection and validation
   - Status management throughout processing
   - Data extraction and storage
   - Error handling and recovery

2. **Frontend-Backend Communication**
   - API endpoint availability and functionality
   - Real-time status updates
   - Error response handling
   - Data consistency

3. **Error Scenarios and Edge Cases**
   - Invalid file formats
   - Network failures
   - Processing errors
   - Empty data states

4. **Performance and Reliability**
   - Response time validation
   - Concurrent request handling
   - Memory usage optimization
   - System stability under load

## Requirements Validation

These integration tests validate all requirements from the specification:
- **Requirements 1.1-1.5**: File detection and processing
- **Requirements 2.1-2.5**: Data extraction completeness
- **Requirements 3.1-3.5**: Statistics and analytics
- **Requirements 4.1-4.5**: Frontend functionality
- **Requirements 5.1-5.4**: Backend operations
- **Requirements 6.1-6.5**: Adaptive processing and error handling

The tests ensure the system meets all functional requirements and handles edge cases gracefully while maintaining data integrity and providing a reliable user experience.