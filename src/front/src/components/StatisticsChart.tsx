import React from 'react'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js'
import { Line, Bar, Doughnut } from 'react-chartjs-2'
import { MonthlyTrend, VendorSummary, CurrencyBreakdown } from '../types'

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
)

interface StatisticsChartProps {
  data: MonthlyTrend[] | VendorSummary[] | CurrencyBreakdown[]
  type: 'line' | 'bar' | 'doughnut'
  title?: string
  height?: number
}

const StatisticsChart: React.FC<StatisticsChartProps> = ({ data, type, title, height = 300 }) => {
  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center text-gray-500" style={{ height }}>
        No data available
      </div>
    )
  }

  // Monthly Trends Chart (Line)
  if (type === 'line' && 'month' in data[0]) {
    const monthlyData = data as MonthlyTrend[]
    const chartData = {
      labels: monthlyData.map(item => item.month),
      datasets: [
        {
          label: 'Total Amount',
          data: monthlyData.map(item => item.totalAmount),
          borderColor: 'rgb(59, 130, 246)',
          backgroundColor: 'rgba(59, 130, 246, 0.1)',
          tension: 0.1,
          fill: true,
        },
        {
          label: 'Invoice Count',
          data: monthlyData.map(item => item.invoiceCount),
          borderColor: 'rgb(16, 185, 129)',
          backgroundColor: 'rgba(16, 185, 129, 0.1)',
          tension: 0.1,
          yAxisID: 'y1',
        },
      ],
    }

    const options = {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'top' as const,
        },
        title: {
          display: !!title,
          text: title,
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            callback: function(value: any) {
              return '$' + Number(value).toLocaleString()
            }
          }
        },
        y1: {
          type: 'linear' as const,
          display: true,
          position: 'right' as const,
          beginAtZero: true,
          grid: {
            drawOnChartArea: false,
          },
          ticks: {
            callback: function(value: any) {
              return Number(value).toString()
            }
          }
        },
      },
    }

    return (
      <div style={{ height }}>
        <Line options={options as any} data={chartData} />
      </div>
    )
  }

  // Vendor Comparison Chart (Bar)
  if (type === 'bar' && 'name' in data[0]) {
    const vendorData = data as VendorSummary[]
    const chartData = {
      labels: vendorData.map(item => item.name),
      datasets: [
        {
          label: 'Total Amount',
          data: vendorData.map(item => item.totalAmount),
          backgroundColor: 'rgba(59, 130, 246, 0.8)',
          borderColor: 'rgb(59, 130, 246)',
          borderWidth: 1,
        },
        {
          label: 'Invoice Count',
          data: vendorData.map(item => item.invoiceCount),
          backgroundColor: 'rgba(16, 185, 129, 0.8)',
          borderColor: 'rgb(16, 185, 129)',
          borderWidth: 1,
          yAxisID: 'y1',
        },
      ],
    }

    const options = {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'top' as const,
        },
        title: {
          display: !!title,
          text: title,
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            callback: function(value: any) {
              return '$' + Number(value).toLocaleString()
            }
          }
        },
        y1: {
          type: 'linear' as const,
          display: true,
          position: 'right' as const,
          beginAtZero: true,
          grid: {
            drawOnChartArea: false,
          },
          ticks: {
            callback: function(value: any) {
              return Number(value).toString()
            }
          }
        },
      },
    }

    return (
      <div style={{ height }}>
        <Bar options={options as any} data={chartData} />
      </div>
    )
  }

  // Currency Breakdown Chart (Doughnut)
  if (type === 'doughnut' && 'currency' in data[0]) {
    const currencyData = data as CurrencyBreakdown[]
    const colors = [
      'rgba(59, 130, 246, 0.8)',
      'rgba(16, 185, 129, 0.8)',
      'rgba(245, 158, 11, 0.8)',
      'rgba(239, 68, 68, 0.8)',
      'rgba(139, 92, 246, 0.8)',
    ]
    
    const chartData = {
      labels: currencyData.map(item => item.currency),
      datasets: [
        {
          data: currencyData.map(item => item.totalAmount),
          backgroundColor: colors.slice(0, currencyData.length),
          borderColor: colors.slice(0, currencyData.length).map(color => color.replace('0.8', '1')),
          borderWidth: 2,
        },
      ],
    }

    const options = {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'top' as const,
        },
        title: {
          display: !!title,
          text: title,
        },
        tooltip: {
          callbacks: {
            label: function(context: any) {
              const label = context.label || ''
              const value = context.parsed
              const total = context.dataset.data.reduce((a: number, b: number) => a + b, 0)
              const percentage = ((value / total) * 100).toFixed(1)
              return `${label}: $${value.toLocaleString()} (${percentage}%)`
            }
          }
        }
      }
    }

    return (
      <div style={{ height }}>
        <Doughnut options={options as any} data={chartData} />
      </div>
    )
  }

  return (
    <div className="flex items-center justify-center text-gray-500" style={{ height }}>
      Invalid chart configuration
    </div>
  )
}

export default StatisticsChart