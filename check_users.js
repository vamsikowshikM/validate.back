const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Env is in the SAME folder now
const envPath = path.join(__dirname, '.env.local');
const envContent = fs.readFileSync(envPath, 'utf8');
const env = {};
envContent.split('\n').forEach(line => {
  const [key, ...value] = line.split('=');
  if (key && value.length > 0) env[key.trim()] = value.join('=').trim();
});

const supabaseUrl = env['NEXT_PUBLIC_SUPABASE_URL'];
const supabaseServiceKey = env['SUPABASE_SERVICE_ROLE_KEY'];

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing env vars:', { supabaseUrl: !!supabaseUrl, supabaseServiceKey: !!supabaseServiceKey });
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function checkUsers() {
  console.log('Checking users for:', supabaseUrl);
  const { data, error } = await supabase.auth.admin.listUsers();
  if (error) {
    console.error('Error listing users:', error);
    return;
  }
  const users = data.users;
  console.log('--- Supabase Users ---');
  if (users.length === 0) console.log('(No users found)');
  users.forEach(u => console.log(`- ${u.email} (${u.id}) - Confirmed? ${u.email_confirmed_at ? 'YES' : 'NO'}`));
  console.log('----------------------');
}

checkUsers();
