import React from 'react'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js'
import { Line } from 'react-chartjs-2'
import { MonthlyTrend } from '../types'

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
)

interface SpendingTrendsChartProps {
  data: MonthlyTrend[]
  height?: number
  showInvoiceCount?: boolean
}

const SpendingTrendsChart: React.FC<SpendingTrendsChartProps> = ({ 
  data, 
  height = 400, 
  showInvoiceCount = true 
}) => {
  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center text-gray-500" style={{ height }}>
        No spending data available
      </div>
    )
  }

  const datasets = [
    {
      label: 'Total Spending',
      data: data.map(item => item.totalAmount),
      borderColor: 'rgb(59, 130, 246)',
      backgroundColor: 'rgba(59, 130, 246, 0.1)',
      tension: 0.4,
      fill: true,
      pointRadius: 6,
      pointHoverRadius: 8,
    }
  ]

  if (showInvoiceCount) {
    datasets.push({
      label: 'Invoice Count',
      data: data.map(item => item.invoiceCount),
      borderColor: 'rgb(16, 185, 129)',
      backgroundColor: 'rgba(16, 185, 129, 0.1)',
      tension: 0.4,
      fill: false,
      pointRadius: 4,
      pointHoverRadius: 6,
      yAxisID: 'y1',
    } as any)
  }

  const chartData = {
    labels: data.map(item => {
      // Format month for better display
      const date = new Date(item.month + '-01')
      return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
    }),
    datasets,
  }

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: 'index' as const,
      intersect: false,
    },
    plugins: {
      legend: {
        position: 'top' as const,
      },
      title: {
        display: true,
        text: 'Spending Trends Over Time',
        font: {
          size: 16,
          weight: 'bold',
        },
      },
      tooltip: {
        callbacks: {
          label: function(context: any) {
            const label = context.dataset.label || ''
            const value = context.parsed.y
            if (label === 'Total Spending') {
              return `${label}: $${(value || 0).toLocaleString()}`
            }
            return `${label}: ${value}`
          }
        }
      }
    },
    scales: {
      x: {
        display: true,
        title: {
          display: true,
          text: 'Month'
        }
      },
      y: {
        type: 'linear',
        display: true,
        position: 'left',
        beginAtZero: true,
        title: {
          display: true,
          text: 'Amount ($)'
        },
        ticks: {
          callback: function(value: any) {
            return '$' + Number(value).toLocaleString()
          }
        }
      },
      ...(showInvoiceCount && {
        y1: {
          type: 'linear' as const,
          display: true,
          position: 'right' as const,
          beginAtZero: true,
          title: {
            display: true,
            text: 'Invoice Count'
          },
          grid: {
            drawOnChartArea: false,
          },
          ticks: {
            callback: function(value: any) {
              return Number(value).toString()
            }
          }
        }
      })
    },
  }

  return (
    <div style={{ height }}>
      <Line options={options as any} data={chartData} />
    </div>
  )
}

export default SpendingTrendsChart