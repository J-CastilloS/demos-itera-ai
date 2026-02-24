import React from 'react'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js'
import { Bar } from 'react-chartjs-2'
import { VendorSummary } from '../types'

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
)

interface VendorComparisonChartProps {
  data: VendorSummary[]
  height?: number
  maxVendors?: number
  sortBy?: 'amount' | 'count'
}

const VendorComparisonChart: React.FC<VendorComparisonChartProps> = ({ 
  data, 
  height = 400, 
  maxVendors = 10,
  sortBy = 'amount'
}) => {
  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center text-gray-500" style={{ height }}>
        No vendor data available
      </div>
    )
  }

  // Sort and limit vendors
  const sortedData = [...data]
    .sort((a, b) => {
      if (sortBy === 'amount') {
        return b.totalAmount - a.totalAmount
      }
      return b.invoiceCount - a.invoiceCount
    })
    .slice(0, maxVendors)

  const chartData = {
    labels: sortedData.map(vendor => {
      // Truncate long vendor names
      return vendor.name.length > 20 ? vendor.name.substring(0, 20) + '...' : vendor.name
    }),
    datasets: [
      {
        label: 'Total Amount',
        data: sortedData.map(vendor => vendor.totalAmount),
        backgroundColor: 'rgba(59, 130, 246, 0.8)',
        borderColor: 'rgb(59, 130, 246)',
        borderWidth: 2,
        borderRadius: 4,
        borderSkipped: false,
      },
      {
        label: 'Invoice Count',
        data: sortedData.map(vendor => vendor.invoiceCount),
        backgroundColor: 'rgba(16, 185, 129, 0.8)',
        borderColor: 'rgb(16, 185, 129)',
        borderWidth: 2,
        borderRadius: 4,
        borderSkipped: false,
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
        display: true,
        text: `Top ${Math.min(maxVendors, data.length)} Vendors by ${sortBy === 'amount' ? 'Amount' : 'Invoice Count'}`,
        font: {
          size: 16,
          weight: 'bold',
        },
      },
      tooltip: {
        callbacks: {
          title: function(context: any) {
            const index = context[0].dataIndex
            return sortedData[index].name
          },
          label: function(context: any) {
            const label = context.dataset.label || ''
            const value = context.parsed.y
            if (label === 'Total Amount') {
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
          text: 'Vendors'
        },
        ticks: {
          maxRotation: 45,
          minRotation: 0,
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
      y1: {
        type: 'linear',
        display: true,
        position: 'right',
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
      },
    },
  }

  return (
    <div style={{ height }}>
      <Bar options={options as any} data={chartData} />
    </div>
  )
}

export default VendorComparisonChart