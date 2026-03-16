import { Card } from './ui/card';
import { Alert, AlertDescription } from './ui/alert';
import { CheckCircle2, Phone, MapPin, Key } from 'lucide-react';

export default function SetupGuide() {
  const twilioConfigured = !!import.meta.env.VITE_TWILIO_CONFIGURED;
  const mapsConfigured = !!import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">CommunityLink Setup Guide</h1>
        <p className="text-gray-600">
          Configure these services to enable full functionality of your platform
        </p>
      </div>

      {/* Status Overview */}
      <div className="grid md:grid-cols-2 gap-4">
        <Card className={`p-4 ${twilioConfigured ? 'bg-green-50 border-green-200' : 'bg-amber-50 border-amber-200'}`}>
          <div className="flex items-start gap-3">
            {twilioConfigured ? (
              <CheckCircle2 className="h-6 w-6 text-green-600 mt-1" />
            ) : (
              <Phone className="h-6 w-6 text-amber-600 mt-1" />
            )}
            <div>
              <h3 className="font-semibold mb-1">SMS / OTP Service</h3>
              <p className="text-sm text-gray-600">
                {twilioConfigured 
                  ? 'Twilio is configured - Real SMS will be sent' 
                  : 'Using mock mode - OTP shown on screen'}
              </p>
            </div>
          </div>
        </Card>

        <Card className={`p-4 ${mapsConfigured ? 'bg-green-50 border-green-200' : 'bg-amber-50 border-amber-200'}`}>
          <div className="flex items-start gap-3">
            {mapsConfigured ? (
              <CheckCircle2 className="h-6 w-6 text-green-600 mt-1" />
            ) : (
              <MapPin className="h-6 w-6 text-amber-600 mt-1" />
            )}
            <div>
              <h3 className="font-semibold mb-1">Google Maps</h3>
              <p className="text-sm text-gray-600">
                {mapsConfigured 
                  ? 'Google Maps API is configured' 
                  : 'Not configured - Maps unavailable'}
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* Twilio Setup */}
      <Card className="p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="h-10 w-10 bg-orange-100 rounded-lg flex items-center justify-center">
            <Phone className="h-5 w-5 text-orange-500" />
          </div>
          <div>
            <h2 className="text-xl font-bold">Twilio SMS Setup (Optional)</h2>
            <p className="text-sm text-gray-600">Enable real OTP via SMS for authentication</p>
          </div>
        </div>

        <Alert className="mb-4 bg-orange-50 border-orange-200">
          <AlertDescription className="text-sm">
            <strong>Note:</strong> The platform works in mock mode without Twilio. OTPs will be displayed on screen for testing.
          </AlertDescription>
        </Alert>

        <div className="space-y-4">
          <div>
            <h3 className="font-semibold mb-2">Step 1: Get Twilio Credentials</h3>
            <ol className="list-decimal list-inside space-y-1 text-sm text-gray-700">
              <li>Sign up for a free Twilio account at <a href="https://www.twilio.com" target="_blank" rel="noopener noreferrer" className="text-orange-500 hover:underline">twilio.com</a></li>
              <li>Get a free trial phone number (Indian numbers supported)</li>
              <li>Copy your Account SID and Auth Token from the dashboard</li>
            </ol>
          </div>

          <div>
            <h3 className="font-semibold mb-2">Step 2: Configure in Supabase</h3>
            <ol className="list-decimal list-inside space-y-1 text-sm text-gray-700">
              <li>Go to your Supabase project dashboard</li>
              <li>Navigate to Settings → Edge Functions → Environment Variables</li>
              <li>Add these three variables (already created for you):
                <ul className="list-disc list-inside ml-6 mt-2 space-y-1">
                  <li><code className="bg-gray-100 px-2 py-1 rounded">TWILIO_ACCOUNT_SID</code></li>
                  <li><code className="bg-gray-100 px-2 py-1 rounded">TWILIO_AUTH_TOKEN</code></li>
                  <li><code className="bg-gray-100 px-2 py-1 rounded">TWILIO_PHONE_NUMBER</code> (format: +1234567890)</li>
                </ul>
              </li>
              <li>Save and restart your Edge Function</li>
            </ol>
          </div>

          <div>
            <h3 className="font-semibold mb-2">Step 3: Test</h3>
            <p className="text-sm text-gray-700">
              After configuration, try logging in with a real phone number. You should receive an SMS with the OTP code.
            </p>
          </div>
        </div>
      </Card>

      {/* Google Maps Setup */}
      <Card className="p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="h-10 w-10 bg-green-100 rounded-lg flex items-center justify-center">
            <MapPin className="h-5 w-5 text-green-600" />
          </div>
          <div>
            <h2 className="text-xl font-bold">Google Maps API Setup</h2>
            <p className="text-sm text-gray-600">Enable live location tracking and maps</p>
          </div>
        </div>

        <Alert className="mb-4 bg-amber-50 border-amber-200">
          <AlertDescription className="text-sm">
            <strong>Required:</strong> Google Maps API is needed for live tracking features to work.
          </AlertDescription>
        </Alert>

        <div className="space-y-4">
          <div>
            <h3 className="font-semibold mb-2">Step 1: Get Google Maps API Key</h3>
            <ol className="list-decimal list-inside space-y-1 text-sm text-gray-700">
              <li>Go to <a href="https://console.cloud.google.com" target="_blank" rel="noopener noreferrer" className="text-orange-500 hover:underline">Google Cloud Console</a></li>
              <li>Create a new project or select an existing one</li>
              <li>Enable these APIs:
                <ul className="list-disc list-inside ml-6 mt-1">
                  <li>Maps JavaScript API</li>
                  <li>Directions API</li>
                  <li>Geocoding API</li>
                </ul>
              </li>
              <li>Go to "Credentials" and create an API key</li>
              <li>Restrict the key to your domain (optional but recommended)</li>
            </ol>
          </div>

          <div>
            <h3 className="font-semibold mb-2">Step 2: Add to Environment</h3>
            <div className="bg-gray-50 p-4 rounded-lg border">
              <p className="text-sm text-gray-700 mb-2">Add this to your environment variables:</p>
              <code className="block bg-white p-3 rounded border text-sm">
                VITE_GOOGLE_MAPS_API_KEY=your_api_key_here
              </code>
            </div>
            <p className="text-xs text-gray-600 mt-2">
              Note: Environment variables starting with VITE_ are exposed to the frontend in Vite applications.
            </p>
          </div>

          <div>
            <h3 className="font-semibold mb-2">Step 3: Configure Supabase Secret</h3>
            <ol className="list-decimal list-inside space-y-1 text-sm text-gray-700">
              <li>Go to Supabase Dashboard → Settings → Edge Functions</li>
              <li>Add <code className="bg-gray-100 px-2 py-1 rounded">GOOGLE_MAPS_API_KEY</code> (already created)</li>
              <li>Paste your API key as the value</li>
              <li>Save the changes</li>
            </ol>
          </div>

          <div>
            <h3 className="font-semibold mb-2">Step 4: Test</h3>
            <p className="text-sm text-gray-700">
              Refresh the page. Maps should load in the dashboard, and live tracking buttons should work.
            </p>
          </div>
        </div>
      </Card>

      {/* Current Status */}
      <Card className="p-6 bg-gradient-to-r from-orange-50 to-rose-50">
        <div className="flex items-start gap-3">
          <Key className="h-6 w-6 text-orange-500 mt-1" />
          <div>
            <h3 className="font-semibold mb-2">Current Configuration Status</h3>
            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2">
                <div className={`h-2 w-2 rounded-full ${twilioConfigured ? 'bg-green-500' : 'bg-gray-400'}`}></div>
                <span>Twilio SMS: {twilioConfigured ? '✓ Configured' : '○ Not configured (using mock mode)'}</span>
              </div>
              <div className="flex items-center gap-2">
                <div className={`h-2 w-2 rounded-full ${mapsConfigured ? 'bg-green-500' : 'bg-gray-400'}`}></div>
                <span>Google Maps: {mapsConfigured ? '✓ Configured' : '○ Not configured'}</span>
              </div>
            </div>
            {(!twilioConfigured || !mapsConfigured) && (
              <p className="text-sm text-gray-600 mt-3">
                The platform will work with limited functionality. Configure the services above to unlock all features.
              </p>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
