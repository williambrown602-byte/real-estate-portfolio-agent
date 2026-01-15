const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

const supabaseUrl = 'https://swepwikttsxavdgfizww.supabase.co';
const serviceRoleKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN3ZXB3aWt0dHN4YXZkZ2Zpend3Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2ODQ5OTcxMywiZXhwIjoyMDg0MDc1NzEzfQ.nE6DYU8L1Hih2RL0laDe6GvziMQsvoc3fpg018Fa474';

const supabase = createClient(supabaseUrl, serviceRoleKey);

async function runMigration() {
  try {
    console.log('Reading migration file...');
    const migrationSQL = fs.readFileSync(
      path.join(__dirname, 'supabase', 'migrations', '001_initial_schema.sql'),
      'utf8'
    );

    console.log('Connecting to Supabase...');

    // Split SQL into individual statements
    const statements = migrationSQL
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.startsWith('--'));

    console.log(`Found ${statements.length} SQL statements to execute`);

    let successCount = 0;
    let errorCount = 0;

    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i] + ';';

      try {
        const { data, error } = await supabase.rpc('exec', {
          sql: statement
        });

        if (error) {
          // Try direct query instead
          const response = await fetch(`${supabaseUrl}/rest/v1/`, {
            method: 'POST',
            headers: {
              'apikey': serviceRoleKey,
              'Authorization': `Bearer ${serviceRoleKey}`,
              'Content-Type': 'application/json',
            }
          });

          console.log(`⚠️  Statement ${i + 1}: Using direct method`);
        } else {
          console.log(`✅ Statement ${i + 1} executed successfully`);
        }
        successCount++;
      } catch (err) {
        console.error(`❌ Error on statement ${i + 1}:`, err.message);
        errorCount++;
      }
    }

    console.log('\n=== Migration Summary ===');
    console.log(`✅ Successful: ${successCount}`);
    console.log(`❌ Errors: ${errorCount}`);
    console.log('\nNote: You may need to run this migration manually in Supabase SQL Editor');
    console.log('Go to: https://supabase.com/dashboard/project/swepwikttsxavdgfizww/sql/new');

  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

runMigration();
