
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = createClient(supabaseUrl, supabaseKey)
export async function testarConexao() {
  const { data, error } = await supabase
    .from('services')
    .select('*')

  if (error) {
    console.error('Erro ao conectar com Supabase:', error.message)
    return
  }

  console.log('Conexão funcionando! Serviços encontrados:', data)
}