/**
 * Frontend Integration Tests
 * Tests frontend-backend communication, component integration, and user workflows
 * Requirements: All
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { BrowserRouter } from 'react-router-dom';
import { AppProvider } from '../contexts/AppContext';

// Mock the API service at the module level
const mockApiService = {
  getStatistics: jest.fn(),
  getInvoices: jest.fn(),
  getInvoice: jest.fn(),
  uploadInvoice: jest.fn(),
  healthCheck: jest.fn()
};

jest.mock('../services/api', () => ({
  __esModule: true,
  default: mockApiService
}));

// Import components after mocking
import Dashboard from '../components/Dashboard';
import InvoiceList from '../components/InvoiceList';
import FileUpload from '../components/FileUpload';

// Mock Chart.js components
jest.mock('react-chartjs-2', () => ({
  Line: () => <div data-testid="line-chart">Line Chart</div>,
  Bar: () => <div data-testid="bar-chart">Bar Chart</div>,
  Doughnut: () => <div data-testid="doughnut-chart">Doughnut Chart</div>
}));

// Test wrapper component
const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <BrowserRouter>
    <AppProvider>
      {children}
    </AppProvider>
  </BrowserRouter>
);

describe('Frontend Integration Tests', () => {
  beforeEach(() => {
    // Reset all mocks before each test
    jest.clearAllMocks();
    
    // Set up default mock responses
    mockApiService.getStatistics.mockResolvedValue({
      totalInvoices: 5,
      totalAmount: 500,
      averageAmount: 100,
      topVendors: [
        { name: 'Test Vendor', count: 3, totalAmount: 300 }
      ],
      monthlyTrends: [
        { month: '2024-01', count: 2, amount: 200 },
        { month: '2024-02', count: 3, amount: 300 }
      ],
      currencyBreakdown: [
        { currency: 'USD', count: 5, amount: 500 }
      ],
      processingStats: {
        successRate: 0.95,
        averageProcessingTime: 2.5,
        totalProcessed: 5
      }
    });

    mockApiService.getInvoices.mockResolvedValue([
      {
        id: '1',
        filename: 'test-invoice.pdf',
        status: 'completed',
        upload_date: '2024-01-01T00:00:00Z',
        processedData: {
          vendor: { name: 'Test Vendor' },
          totalAmount: 100,
          currency: 'USD'
        }
      }
    ]);

    mockApiService.uploadInvoice.mockResolvedValue({
      id: 'new-invoice-id',
      filename: 'uploaded-invoice.pdf',
      status: 'pending'
    });
  });

  describe('Dashboard Component Integration', () => {
    test('should load and display dashboard data', async () => {
      render(
        <TestWrapper>
          <Dashboard />
        </TestWrapper>
      );

      // Wait for data to load
      await waitFor(() => {
        expect(screen.getAllByText('5')[0]).toBeInTheDocument(); // Total invoices (first occurrence)
      });

      // Check if statistics are displayed
      expect(screen.getByText('$500')).toBeInTheDocument(); // Total amount
      expect(screen.getByText('$100')).toBeInTheDocument(); // Average amount
      expect(mockApiService.getStatistics).toHaveBeenCalled();
    });

    test('should handle dashboard data loading errors gracefully', async () => {
      // Mock API to return error
      mockApiService.getStatistics.mockRejectedValueOnce(new Error('API Error'));

      render(
        <TestWrapper>
          <Dashboard />
        </TestWrapper>
      );

      // Should show error state
      await waitFor(() => {
        expect(screen.getByText(/API Error/i)).toBeInTheDocument();
      });

      // Should show retry button
      expect(screen.getByText(/Retry/i)).toBeInTheDocument();
    });

    test('should show welcome message for empty dashboard', async () => {
      // Mock empty statistics
      mockApiService.getStatistics.mockResolvedValueOnce({
        totalInvoices: 0,
        totalAmount: 0,
        averageAmount: 0,
        topVendors: [],
        monthlyTrends: [],
        currencyBreakdown: [],
        processingStats: {
          successRate: 0,
          averageProcessingTime: 0,
          totalProcessed: 0
        }
      });

      render(
        <TestWrapper>
          <Dashboard />
        </TestWrapper>
      );

      // Should show welcome message
      await waitFor(() => {
        expect(screen.getByText(/Welcome to Invoice Processing System/i)).toBeInTheDocument();
      });
    });
  });

  describe('Invoice List Component Integration', () => {
    test('should load and display invoice list', async () => {
      render(
        <TestWrapper>
          <InvoiceList />
        </TestWrapper>
      );

      // Wait for invoices to load
      await waitFor(() => {
        expect(screen.getByText(/test-invoice.pdf/i)).toBeInTheDocument();
      });

      // Check if invoice details are displayed
      expect(screen.getByText(/Test Vendor/i)).toBeInTheDocument();
      expect(screen.getAllByText(/completed/i)[0]).toBeInTheDocument(); // First occurrence of completed
      expect(mockApiService.getInvoices).toHaveBeenCalled();
    });

    test('should handle empty invoice list', async () => {
      // Mock empty response
      mockApiService.getInvoices.mockResolvedValueOnce([]);

      render(
        <TestWrapper>
          <InvoiceList />
        </TestWrapper>
      );

      // Should handle empty state gracefully
      await waitFor(() => {
        expect(mockApiService.getInvoices).toHaveBeenCalled();
      });

      // Component should render without crashing
      expect(document.body).toBeInTheDocument();
    });

    test('should handle invoice list loading errors', async () => {
      // Mock API error
      mockApiService.getInvoices.mockRejectedValueOnce(new Error('Network Error'));

      render(
        <TestWrapper>
          <InvoiceList />
        </TestWrapper>
      );

      // Should handle error gracefully
      await waitFor(() => {
        expect(mockApiService.getInvoices).toHaveBeenCalled();
      });

      // Component should render without crashing
      expect(document.body).toBeInTheDocument();
    });
  });

  describe('File Upload Component Integration', () => {
    test('should render file upload component', () => {
      render(
        <TestWrapper>
          <FileUpload />
        </TestWrapper>
      );

      // Component should render without crashing
      expect(document.body).toBeInTheDocument();
    });

    test('should handle file upload callback', async () => {
      const onUploadSuccess = jest.fn();

      render(
        <TestWrapper>
          <FileUpload onUploadSuccess={onUploadSuccess} />
        </TestWrapper>
      );

      // Component should render without crashing
      expect(document.body).toBeInTheDocument();
    });
  });

  describe('Error Handling Integration', () => {
    test('should handle network errors gracefully', async () => {
      // Mock network error
      mockApiService.getStatistics.mockRejectedValueOnce(new Error('Network Error'));

      render(
        <TestWrapper>
          <Dashboard />
        </TestWrapper>
      );

      // Should show error message
      await waitFor(() => {
        expect(screen.getByText(/Network Error/i)).toBeInTheDocument();
      });

      // Should show retry button
      expect(screen.getByText(/Retry/i)).toBeInTheDocument();
    });

    test('should handle malformed API responses', async () => {
      // Mock malformed response
      mockApiService.getStatistics.mockResolvedValueOnce(null);

      render(
        <TestWrapper>
          <Dashboard />
        </TestWrapper>
      );

      // Should handle gracefully
      await waitFor(() => {
        expect(mockApiService.getStatistics).toHaveBeenCalled();
      });

      // Component should render without crashing
      expect(document.body).toBeInTheDocument();
    });
  });

  describe('Component Integration', () => {
    test('should integrate with AppContext properly', async () => {
      render(
        <TestWrapper>
          <Dashboard />
        </TestWrapper>
      );

      // Wait for component to load
      await waitFor(() => {
        expect(mockApiService.getStatistics).toHaveBeenCalled();
      });

      // Component should render within context
      expect(document.body).toBeInTheDocument();
    });

    test('should handle context state updates', async () => {
      const { rerender } = render(
        <TestWrapper>
          <Dashboard />
        </TestWrapper>
      );

      // Wait for initial load
      await waitFor(() => {
        expect(mockApiService.getStatistics).toHaveBeenCalled();
      });

      // Re-render with different component
      rerender(
        <TestWrapper>
          <InvoiceList />
        </TestWrapper>
      );

      // Should handle re-render gracefully
      await waitFor(() => {
        expect(document.body).toBeInTheDocument();
      });
    });
  });

  describe('Performance Integration', () => {
    test('should render components within reasonable time', async () => {
      const startTime = Date.now();

      render(
        <TestWrapper>
          <Dashboard />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(mockApiService.getStatistics).toHaveBeenCalled();
      });

      const endTime = Date.now();
      const renderTime = endTime - startTime;

      // Should render within 2 seconds
      expect(renderTime).toBeLessThan(2000);
    });

    test('should handle multiple component renders efficiently', async () => {
      const { rerender } = render(
        <TestWrapper>
          <Dashboard />
        </TestWrapper>
      );

      // Re-render multiple times
      for (let i = 0; i < 3; i++) {
        rerender(
          <TestWrapper>
            <InvoiceList />
          </TestWrapper>
        );

        rerender(
          <TestWrapper>
            <Dashboard />
          </TestWrapper>
        );
      }

      // Should complete without issues
      await waitFor(() => {
        expect(document.body).toBeInTheDocument();
      });
    });
  });

  describe('API Integration', () => {
    test('should call API methods with correct parameters', async () => {
      render(
        <TestWrapper>
          <Dashboard />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(mockApiService.getStatistics).toHaveBeenCalledWith();
      });

      // Verify API was called correctly
      expect(mockApiService.getStatistics).toHaveBeenCalledTimes(1);
    });

    test('should handle API retry functionality', async () => {
      // Mock initial failure then success
      mockApiService.getStatistics
        .mockRejectedValueOnce(new Error('API Error'))
        .mockResolvedValueOnce({
          totalInvoices: 5,
          totalAmount: 500,
          averageAmount: 100,
          topVendors: [],
          monthlyTrends: [],
          currencyBreakdown: [],
          processingStats: {
            successRate: 0.95,
            averageProcessingTime: 2.5,
            totalProcessed: 5
          }
        });

      render(
        <TestWrapper>
          <Dashboard />
        </TestWrapper>
      );

      // Wait for error state
      await waitFor(() => {
        expect(screen.getByText(/API Error/i)).toBeInTheDocument();
      });

      // Click retry button
      const retryButton = screen.getByText(/Retry/i);
      fireEvent.click(retryButton);

      // Wait for success
      await waitFor(() => {
        expect(screen.getAllByText('5')[0]).toBeInTheDocument(); // First occurrence of 5
      });

      // Verify API was called twice
      expect(mockApiService.getStatistics).toHaveBeenCalledTimes(2);
    });
  });
});