import React, { useState, useRef } from 'react'
import ApiService from '../services/api'

interface FileUploadProps {
  onUploadSuccess?: () => void
}

interface UploadResult {
  filename: string
  success: boolean
  error?: string
}

const FileUpload: React.FC<FileUploadProps> = ({ onUploadSuccess }) => {
  const [uploading, setUploading] = useState(false)
  const [dragActive, setDragActive] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [uploadResults, setUploadResults] = useState<UploadResult[]>([])
  const [progress, setProgress] = useState<{ completed: number; total: number } | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const supportedTypes = ['application/pdf', 'image/png', 'image/jpeg', 'image/jpg']
  const maxFileSize = 10 * 1024 * 1024 // 10MB

  const validateFile = (file: File): string | null => {
    if (!supportedTypes.includes(file.type)) {
      return 'Tipo de archivo no soportado. Por favor sube archivos PDF, PNG, JPG o JPEG.'
    }
    if (file.size > maxFileSize) {
      return 'Archivo demasiado grande. Por favor sube archivos menores a 10MB.'
    }
    return null
  }

  const handleFiles = async (files: FileList) => {
    const fileArray = Array.from(files)
    if (fileArray.length === 0) return

    // Validar todos los archivos primero
    const validFiles: File[] = []
    const validationErrors: string[] = []

    fileArray.forEach(file => {
      const error = validateFile(file)
      if (error) {
        validationErrors.push(`${file.name}: ${error}`)
      } else {
        validFiles.push(file)
      }
    })

    if (validFiles.length === 0) {
      setError(validationErrors.join('\n'))
      setSuccess(null)
      setUploadResults([])
      return
    }

    setError(null)
    setSuccess(null)
    setUploadResults([])
    setUploading(true)

    try {
      if (validFiles.length === 1) {
        // Subida individual
        await ApiService.uploadInvoice(validFiles[0])
        setSuccess(`Archivo "${validFiles[0].name}" subido exitosamente y está siendo procesado.`)
      } else {
        // Subida múltiple (archivo por archivo con concurrencia limitada)
        setProgress({ completed: 0, total: validFiles.length })
        const result = await ApiService.uploadMultipleInvoices(validFiles, (completed, total) => {
          setProgress({ completed, total })
        })
        
        const results: UploadResult[] = [
          ...result.success.map(inv => ({ filename: inv.filename || 'archivo', success: true })),
          ...result.failed.map(f => ({ filename: f.file, success: false, error: f.error }))
        ]
        
        setUploadResults(results)
        
        const successCount = result.success.length
        const failedCount = result.failed.length
        
        if (failedCount === 0) {
          setSuccess(`${successCount} archivo(s) subido(s) exitosamente.`)
        } else if (successCount === 0) {
          setError(`Error al subir ${failedCount} archivo(s).`)
        } else {
          setSuccess(`${successCount} archivo(s) subido(s). ${failedCount} fallaron.`)
        }
      }

      // Agregar errores de validación si los hay
      if (validationErrors.length > 0) {
        setError(prev => prev ? `${prev}\n${validationErrors.join('\n')}` : validationErrors.join('\n'))
      }
      
      if (onUploadSuccess) {
        onUploadSuccess()
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al subir los archivos. Por favor intenta de nuevo.')
    } finally {
      setUploading(false)
      setProgress(null)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true)
    } else if (e.type === 'dragleave') {
      setDragActive(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault()
    if (e.target.files && e.target.files.length > 0) {
      handleFiles(e.target.files)
    }
  }

  const onButtonClick = () => {
    fileInputRef.current?.click()
  }

  return (
    <div className="w-full">
      <div
        className={`relative border-2 border-dashed rounded-lg p-6 transition-colors ${
          dragActive
            ? 'border-blue-400 bg-blue-50'
            : 'border-gray-300 hover:border-gray-400'
        } ${uploading ? 'opacity-50 pointer-events-none' : ''}`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          accept=".pdf,.png,.jpg,.jpeg"
          onChange={handleChange}
          disabled={uploading}
          multiple
        />
        
        <div className="text-center">
          {uploading ? (
            <div className="space-y-4">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
              <p className="text-sm text-gray-600">
                {progress
                  ? `Procesando ${progress.completed} de ${progress.total} archivo(s)...`
                  : 'Subiendo archivo(s)...'}
              </p>
              {progress && (
                <div className="w-full max-w-xs mx-auto bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${(progress.completed / progress.total) * 100}%` }}
                  ></div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <svg
                className="mx-auto h-12 w-12 text-gray-400"
                stroke="currentColor"
                fill="none"
                viewBox="0 0 48 48"
              >
                <path
                  d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <div>
                <p className="text-sm text-gray-600">
                  <button
                    type="button"
                    className="font-medium text-blue-600 hover:text-blue-500"
                    onClick={onButtonClick}
                  >
                    Haz clic para subir
                  </button>{' '}
                  o arrastra y suelta
                </p>
                <p className="text-xs text-gray-500">
                  PDF, PNG, JPG, JPEG hasta 10MB (múltiples archivos permitidos)
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="mt-3 text-sm text-red-600">
          {error}
        </div>
      )}

      {success && (
        <div className="mt-3 text-sm text-green-600">
          {success}
        </div>
      )}

      {uploadResults.length > 0 && (
        <div className="mt-3 space-y-1">
          {uploadResults.map((result, index) => (
            <div key={index} className={`text-xs flex items-center gap-2 ${result.success ? 'text-green-600' : 'text-red-600'}`}>
              {result.success ? (
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              ) : (
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              )}
              <span>{result.filename}</span>
              {result.error && <span className="text-gray-500">- {result.error}</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default FileUpload