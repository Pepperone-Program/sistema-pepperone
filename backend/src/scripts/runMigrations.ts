import '../module-alias';
import { closeDatabasePool } from '@database/connection';
import { migrate, rollback } from '@database/migrations';

const command = process.argv[2] || 'up';
const landingVersions = ['008_landing_pages', '009_landing_pages_company'];
const migrationGroups: Record<string, readonly string[]> = {
  'landing-pages': landingVersions,
  'pre-deploy': [...landingVersions, '011_orcamento_atribuicao'],
};
(command === 'down' ? rollback() : migrate(migrationGroups[command]))
  .then(closeDatabasePool)
  .catch(async (error) => { console.error(error); await closeDatabasePool(); process.exit(1); });
