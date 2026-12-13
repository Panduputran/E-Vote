import { CreditCard } from 'lucide-react';
import BorderoTableView from './BorderoTableView';
import { useCedants } from '../../hooks/useCedants';

export default function FormKredit() {
  const { cedants: creditCedants } = useCedants('CREDIT');

  return (
    <BorderoTableView
      cob="CREDIT"
      cedants={creditCedants}
      title="Credit Bordereau"
      description="Consolidated premium and claim records for the Credit class of business."
      icon={CreditCard}
    />
  );
}
