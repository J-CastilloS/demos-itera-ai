# Sistema de Procesamiento de Facturas

Sistema inteligente de procesamiento de facturas que extrae automáticamente información de documentos usando servicios de AWS (Textract y Bedrock) con interfaz web moderna.

## Estructura del Proyecto

```
├── src/
│   ├── back/                 # Backend Express API
│   │   ├── routes/          # Rutas API (invoices, statistics, dashboard, processing)
│   │   ├── services/        # Servicios de negocio
│   │   ├── migrations/      # Migraciones de base de datos
│   │   └── tests/           # Tests unitarios e integración
│   └── front/               # Frontend React + TypeScript
│       └── src/
│           ├── components/  # Componentes React
│           ├── services/    # Cliente API
│           └── types/       # Definiciones TypeScript
├── docs/                    # Directorio monitoreado para facturas
├── db/                      # Base de datos SQLite
└── .env                     # Variables de entorno
```

## Stack Tecnológico

### Backend
- Node.js 18 + Express.js
- SQLite para almacenamiento local
- AWS SDK v3 (Textract + Bedrock)
- Chokidar para monitoreo de archivos
- Jest + fast-check para testing

### Frontend
- React 18 + TypeScript
- Vite para build
- Tailwind CSS para estilos
- Chart.js para visualizaciones
- Axios para comunicación API

## Instalación

### Requisitos
- Node.js 18 o superior
- Credenciales AWS configuradas

### Pasos

1. Instalar dependencias:
```bash
npm run install:all
```

2. Configurar `.env`:
```env
AWS_ACCESS_KEY_ID=tu_access_key
AWS_SECRET_ACCESS_KEY=tu_secret_key
AWS_REGION=us-east-1
DATABASE_PATH=./db/database.db
PORT=3001
DOCS_DIRECTORY=./docs
TEXTRACT_CONFIDENCE_THRESHOLD=0.8
BEDROCK_MODEL_ID=anthropic.claude-3-haiku-20240307-v1:0
```

3. Iniciar en desarrollo:
```bash
npm run dev
```

O por separado:
```bash
npm run dev:backend    # Backend en puerto 3001
npm run dev:frontend   # Frontend en puerto 3000
```

## Funcionalidades Principales

### 1. Procesamiento Inteligente de Facturas
- **Detección automática**: Monitorea el directorio `/docs` para nuevos archivos
- **Formatos soportados**: PDF, PNG, JPG, JPEG, GIF, WEBP
- **Procesamiento dual**:
  - AWS Textract para extracción OCR estructurada
  - AWS Bedrock (Claude 3) para análisis inteligente y validación
- **Selección automática de servicio**: Elige el mejor método según tipo de documento y confianza
- **Fallback inteligente**: Si un servicio falla, intenta con el otro automáticamente
- **Validación de facturas**: Detecta si el documento es realmente una factura o no

### 2. Extracción de Datos
Extrae automáticamente:
- **Información del proveedor**: Nombre, dirección, NIF/CIF, teléfono, email
- **Información del cliente**: Nombre, dirección, NIF/CIF
- **Detalles de factura**: Número, fecha de emisión, fecha de vencimiento, moneda
- **Conceptos/líneas**: Descripción, cantidad, precio unitario, precio total
- **Totales financieros**: Subtotal, impuestos, descuentos, total

### 3. Dashboard Principal
- Resumen de métricas clave (total facturas, monto total, promedio, tasa de éxito)
- Lista de facturas recientes con estado en tiempo real
- Subida manual de archivos con drag & drop
- Vista rápida de principales proveedores

### 4. Gestión de Facturas
- Lista completa con filtros por estado (pendiente, procesando, completada, error)
- Vista detallada de cada factura con toda la información extraída
- Actualización en tiempo real del estado de procesamiento
- Eliminación de facturas con confirmación
- Indicadores visuales de confianza de extracción

### 5. Estadísticas y Analytics
- **Métricas básicas**: Total de facturas, montos, promedios, mínimos, máximos
- **Análisis por proveedor**: Top proveedores por monto y frecuencia
- **Tendencias temporales**: 
  - Gráficos mensuales de gastos
  - Análisis trimestral
  - Patrones por día de la semana
  - Crecimiento mes a mes
- **Desglose por moneda**: Distribución de facturas por divisa
- **Estadísticas de procesamiento**: 
  - Métodos de extracción utilizados
  - Distribución de confianza
  - Análisis de errores
  - Tiempo promedio de procesamiento

### 6. Visualizaciones
- Gráfico de tendencias de gastos (línea temporal)
- Comparación de proveedores (barras)
- Desglose por moneda (dona)
- Filtros avanzados por fecha, proveedor, moneda y monto
- Exportación de datos (CSV y JSON)

### 7. Sistema de Colas y Procesamiento
- Cola de procesamiento con reintentos automáticos (máx 3 intentos)
- Procesamiento concurrente (2 archivos simultáneos)
- Manejo de errores con mensajes descriptivos
- Limpieza automática de tareas antiguas
- Logging detallado de patrones de procesamiento

## API Endpoints

### Facturas
- `GET /api/invoices` - Listar todas las facturas
- `GET /api/invoices/:id` - Obtener detalles de una factura
- `POST /api/invoices/upload` - Subir factura manualmente
- `POST /api/invoices/:id/reprocess` - Reprocesar una factura
- `DELETE /api/invoices/:id` - Eliminar una factura

### Estadísticas
- `GET /api/statistics` - Obtener estadísticas completas
- `GET /api/statistics/vendors` - Estadísticas por proveedor
- `GET /api/statistics/trends` - Tendencias temporales
- `GET /api/statistics/currencies` - Desglose por moneda

### Dashboard
- `GET /api/dashboard` - Métricas del dashboard principal

### Procesamiento
- `GET /api/processing/status` - Estado del pipeline de procesamiento
- `POST /api/processing/process` - Procesar archivo específico manualmente

### Sistema
- `GET /health` - Health check del servidor
- `GET /config` - Configuración actual (solo desarrollo)

## Variables de Entorno

| Variable | Descripción | Valor por Defecto |
|----------|-------------|-------------------|
| `AWS_ACCESS_KEY_ID` | Clave de acceso AWS | Requerido |
| `AWS_SECRET_ACCESS_KEY` | Clave secreta AWS | Requerido |
| `AWS_REGION` | Región AWS | `us-east-1` |
| `DATABASE_PATH` | Ruta base de datos SQLite | `./db/database.db` |
| `PORT` | Puerto del servidor backend | `3001` |
| `DOCS_DIRECTORY` | Directorio monitoreado | `./docs` |
| `TEXTRACT_CONFIDENCE_THRESHOLD` | Umbral de confianza Textract | `0.8` |
| `BEDROCK_MODEL_ID` | Modelo Bedrock a usar | `anthropic.claude-3-haiku-20240307-v1:0` |
| `BEDROCK_MAX_TOKENS` | Tokens máximos Bedrock | `4000` |
| `BEDROCK_TEMPERATURE` | Temperatura del modelo | `0.1` |

## Testing

```bash
# Todos los tests
npm test

# Solo backend
npm run test:backend

# Solo frontend
npm run test:frontend

# Con watch mode
npm run test:watch
```

Tests incluyen:
- Tests unitarios de servicios (Textract, Bedrock, Database, Statistics)
- Tests de integración del pipeline completo
- Property-based testing con fast-check

## Uso

### Método 1: Monitoreo Automático
1. Coloca archivos PDF/imagen en el directorio `/docs`
2. El sistema detecta y procesa automáticamente
3. Revisa resultados en la interfaz web

### Método 2: Subida Manual
1. Accede a `http://localhost:3000`
2. Usa el componente de subida (drag & drop o click)
3. El archivo se procesa inmediatamente

## Características Técnicas

### Procesamiento Inteligente
- Selección automática entre Textract y Bedrock según:
  - Tipo de archivo (Bedrock solo soporta imágenes)
  - Confianza de extracción previa
  - Complejidad del documento
  - Campos críticos faltantes
- Sistema de fallback: Si un servicio falla, intenta con el otro
- Validación de facturas: Detecta documentos que no son facturas

### Optimizaciones
- Procesamiento concurrente de múltiples archivos
- Reintentos automáticos con backoff exponencial
- Limpieza periódica de datos antiguos
- Caché de estadísticas calculadas
- Actualización en tiempo real vía polling

### Seguridad
- Validación de tipos de archivo
- Límite de tamaño de archivo (10MB por defecto)
- Sanitización de nombres de archivo
- Manejo seguro de credenciales AWS
- CORS configurado para desarrollo

## Scripts Disponibles

```bash
npm run install:all      # Instalar todas las dependencias
npm run dev              # Desarrollo (frontend + backend)
npm run dev:backend      # Solo backend
npm run dev:frontend     # Solo frontend
npm run build            # Build producción
npm run build:backend    # Build backend
npm run build:frontend   # Build frontend
npm run test             # Ejecutar todos los tests
npm run test:backend     # Tests backend
npm run test:frontend    # Tests frontend
npm start                # Iniciar en producción
```

## Arquitectura

### Pipeline de Procesamiento
1. **FileWatcher**: Detecta nuevos archivos en `/docs`
2. **ProcessingQueue**: Encola archivos para procesamiento
3. **ServiceSelector**: Selecciona Textract o Bedrock
4. **DataExtraction**: Coordina extracción y transformación
5. **DatabaseService**: Almacena resultados en SQLite
6. **StatisticsService**: Calcula métricas y analytics

### Flujo de Datos
```
Archivo → FileWatcher → Queue → ServiceSelector → 
  ↓
Textract/Bedrock → DataExtraction → Database → 
  ↓
API → Frontend → Usuario
```