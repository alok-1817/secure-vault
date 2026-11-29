import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { registerSW } from 'virtual:pwa-register'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import { DocumentDraftProvider } from './context/DocumentDraftContext.jsx'
import { EncryptionProvider } from './context/EncryptionContext.jsx'
import { LockProvider } from './context/LockContext.jsx'
import { SongDraftProvider } from './context/SongDraftContext.jsx'
import { ToastProvider } from './context/ToastContext.jsx'
import './index.css'

registerSW({ immediate: true })

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <LockProvider>
          <EncryptionProvider>
            <DocumentDraftProvider>
              <SongDraftProvider>
                <ToastProvider>
                  <App />
                </ToastProvider>
              </SongDraftProvider>
            </DocumentDraftProvider>
          </EncryptionProvider>
        </LockProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>,
)
