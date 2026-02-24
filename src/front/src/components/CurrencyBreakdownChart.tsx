import React from 'react'
import {
  Chart as ChartJS,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js'
import { Doughnut } from 'react-chartjs-2'
import { CurrencyBreakdown } from '../types'

ChartJS.register(
  ArcElement,
  Title,
  Tooltip,
  Legend
)

interface CurrencyBreakdownChartProps {
  data: CurrencyBreakdown[]
  height?: number
}

const CurrencyBreakdownChart: React.FC<CurrencyBreakdownChartProps> = ({ 
  data, 
  height = 400 
}) => {
  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center text-gray-500" style={{ height }}>
        No currency data available
      </div>
    )
  }

  const colors = [
    'rgba(59, 130, 246, 0.8)',   // Blue
    'rgba(16, 185, 129, 0.8)',   // Green
    'rgba(245, 158, 11, 0.8)',   // Yellow
    'rgba(239, 68, 68, 0.8)',    // Red
    'rgba(139, 92, 246, 0.8)',   // Purple
    'rgba(236, 72, 153, 0.8)',   // Pink
    'rgba(14, 165, 233, 0.8)',   // Sky
    'rgba(34, 197, 94, 0.8)',    // Emerald
  ]

  const borderColors = colors.map(color => color.replace('0.8', '1'))

  const chartData = {
    labels: data.map(item => item.currency),
    datasets: [
      {
        data: data.map(item => item.totalAmount),
        backgroundColor: colors.slice(0, data.length),
        borderColor: borderColors.slice(0, data.length),
        borderWidth: 2,
        hoverOffset: 4,
      },
    ],
  }

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'right' as const,
        labels: {
          usePointStyle: true,
          padding: 20,
          generateLabels: function(chart: any) {
            const data = chart.data
            if (data.labels && data.datasets.length) {
              return data.labels.map((label: any, i: number) => {
                const dataset = data.datasets[0]
                const value = dataset.data[i] as number
                const total = (dataset.data as number[]).reduce((a, b) => a + b, 0)
                const percentage = ((value / total) * 100).toFixed(1)
                
                return {
                  text: `${label}: ${percentage}%`,
                  fillStyle: (dataset.backgroundColor as string[])?.[i] || '',
                  strokeStyle: (dataset.borderColor as string[])?.[i] || '',
                  lineWidth: dataset.borderWidth as number,
                  hidden: false,
                  index: i,
                  pointStyle: 'circle',
                }
              })
            }
            return []
          }
        }
      },
      title: {
        display: true,
        text: 'Currency Breakdown',
        font: {
          size: 16,
          weight: 'bold',
        },
      },
      tooltip: {
        callbacks: {
          label: function(context: any) {
            const label = context.label || ''
            const value = context.parsed
            const total = (context.dataset.data as number[]).reduce((a, b) => a + b, 0)
            const percentage = ((value / total) * 100).toFixed(1)
            const currencyData = data[context.dataIndex]
            return [
              `${label}: $${value.toLocaleString()}`,
              `Percentage: ${percentage}%`,
              `Invoices: ${currencyData.invoiceCount}`
            ]
          }
        }
      }
    },
    cutout: '50%',
  }

  return (
    <div className="flex items-center justify-center" style={{ height }}>
      <Doughnut options={options as any} data={chartData} />
    </div>
  )
}

export default CurrencyBreakdownChart