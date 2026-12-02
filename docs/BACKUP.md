# Backup and recovery

- **Database**: Supabase takes daily backups on paid plans (Point-in-Time Recovery is an add-on). For an extra copy: `pg_dump "$DATABASE_URL_UNPOOLED" -Fc -f authority-$(date +%F).dump` and store it privately.
- **Restore**: `pg_restore --clean --no-owner -d "$DATABASE_URL_UNPOOLED" authority-YYYY-MM-DD.dump`.
- **Files**: copy the storage bucket with the Supabase CLI or S3-compatible tools.
- **ENCRYPTION_KEY**: store it in a password manager. Without it, stored integration credentials and existing review links cannot be decrypted after a restore.
- **Exports**: Settings, Export your data, gives CSV files for every record type.
