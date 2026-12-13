import { Building2 } from 'lucide-react';
import BorderoTableView from './BorderoTableView';
import { useCedants } from '../../hooks/useCedants';

export default function FormFire() {
  const { cedants: fireCedants } = useCedants('FIRE');

  return (
    <BorderoTableView
      cob="FIRE"
      cedants={fireCedants}
      title="Fire Bordereau"
      description="Consolidated premium and claim records for the Fire class of business."
      icon={Building2}
    />
  );
}
