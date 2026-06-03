import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import { ClerkProvider } from '@clerk/clerk-react'

// Import Publishable Key
const PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY
const isKeyConfigured = PUBLISHABLE_KEY && 
                        PUBLISHABLE_KEY !== 'your_clerk_publishable_key_here' && 
                        (PUBLISHABLE_KEY.startsWith('pk_test_') || PUBLISHABLE_KEY.startsWith('pk_live_'));

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {isKeyConfigured ? (
      <ClerkProvider publishableKey={PUBLISHABLE_KEY} afterSignOutUrl="/">
        <App />
      </ClerkProvider>
    ) : (
      <App missingClerkKey={true} />
    )}
  </React.StrictMode>,
)
