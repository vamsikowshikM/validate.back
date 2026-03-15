const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

const envPath = path.join(__dirname, '.env.local');
const envContent = fs.readFileSync(envPath, 'utf8');
const env = {};
envContent.split('\n').forEach(line => {
  const [key, ...value] = line.split('=');
  if (key && value.length > 0) env[key.trim()] = value.join('=').trim();
});

const supabaseUrl = env['NEXT_PUBLIC_SUPABASE_URL'];
const supabaseServiceKey = env['SUPABASE_SERVICE_ROLE_KEY'];

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function resetPassword() {
  const email = 'vamsikowshik0@gmail.com';
  const newPassword = 'password123';
  
  console.log(`Resetting password for ${email}...`);
  const { data, error } = await supabase.auth.admin.updateUserById(
    '3e828e1b-e021-4d7b-8e16-ac47be417d30', 
    { password: newPassword }
  );
  
  if (error) {
    console.error('Error resetting password:', error);
    return;
  }
  console.log('Password reset successfully!');
}

resetPassword();
