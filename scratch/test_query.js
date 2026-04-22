
import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

dotenv.config({ path: path.resolve(__dirname, '../.env.local') })

const supabaseUrl = process.env.VITE_SUPABASE_URL
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY

const supabase = createClient(supabaseUrl, supabaseKey)

async function testQuery() {
  console.log('Testing query with .not("status", "in", "(...)")')
  try {
    const { data, error, status } = await supabase
      .from('app_bookings')
      .select('*')
      .not('status', 'in', '("completed","cancelled")')
      .limit(1)

    if (error) {
      console.error('Query 1 failed:', error.message, 'Status:', status)
    } else {
      console.log('Query 1 successful:', data.length, 'rows')
    }

    console.log('Testing query with .not("status", "in", ["completed", "cancelled"])')
    const { data: data2, error: error2, status: status2 } = await supabase
      .from('app_bookings')
      .select('*')
      .not('status', 'in', ['completed', 'cancelled'])
      .limit(1)

    if (error2) {
      console.error('Query 2 failed:', error2.message, 'Status:', status2)
    } else {
      console.log('Query 2 successful:', data2.length, 'rows')
    }
  } catch (err) {
    console.error('Unexpected error:', err)
  }
}

testQuery()
