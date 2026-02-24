import React, { createContext, useContext, useReducer, ReactNode } from 'react'
import { InvoiceDocument, InvoiceStatistics } from '../types'

interface AppState {
  invoices: InvoiceDocument[]
  statistics: InvoiceStatistics | null
  loading: {
    invoices: boolean
    statistics: boolean
  }
  errors: {
    invoices: string | null
    statistics: string | null
  }
}

type AppAction =
  | { type: 'SET_INVOICES'; payload: InvoiceDocument[] }
  | { type: 'SET_STATISTICS'; payload: InvoiceStatistics }
  | { type: 'SET_LOADING'; payload: { key: keyof AppState['loading']; value: boolean } }
  | { type: 'SET_ERROR'; payload: { key: keyof AppState['errors']; value: string | null } }
  | { type: 'ADD_INVOICE'; payload: InvoiceDocument }
  | { type: 'UPDATE_INVOICE'; payload: InvoiceDocument }
  | { type: 'REMOVE_INVOICE'; payload: string }

const initialState: AppState = {
  invoices: [],
  statistics: null,
  loading: {
    invoices: false,
    statistics: false,
  },
  errors: {
    invoices: null,
    statistics: null,
  },
}

function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_INVOICES':
      return {
        ...state,
        invoices: action.payload,
        errors: { ...state.errors, invoices: null },
      }
    case 'SET_STATISTICS':
      return {
        ...state,
        statistics: action.payload,
        errors: { ...state.errors, statistics: null },
      }
    case 'SET_LOADING':
      return {
        ...state,
        loading: { ...state.loading, [action.payload.key]: action.payload.value },
      }
    case 'SET_ERROR':
      return {
        ...state,
        errors: { ...state.errors, [action.payload.key]: action.payload.value },
      }
    case 'ADD_INVOICE':
      return {
        ...state,
        invoices: [action.payload, ...state.invoices],
      }
    case 'UPDATE_INVOICE':
      return {
        ...state,
        invoices: state.invoices.map(invoice =>
          invoice.id === action.payload.id ? action.payload : invoice
        ),
      }
    case 'REMOVE_INVOICE':
      return {
        ...state,
        invoices: state.invoices.filter(invoice => invoice.id !== action.payload),
      }
    default:
      return state
  }
}

interface AppContextType {
  state: AppState
  dispatch: React.Dispatch<AppAction>
}

const AppContext = createContext<AppContextType | undefined>(undefined)

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, initialState)

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  )
}

export function useAppContext() {
  const context = useContext(AppContext)
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider')
  }
  return context
}

export default AppContext